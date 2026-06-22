'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCart } from '@/app/context/CartContext';
import { useAuth } from '@/app/context/AuthContext';
import { Address } from '@/app/types';
import api from '@/app/lib/api';
import { formatPrice } from '@/app/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

const ONLINE_PAYMENTS_ENABLED = process.env.NEXT_PUBLIC_ENABLE_ONLINE_PAYMENTS === 'true';

const formSchema = z.object({
  addressId: z.string().optional(),
  newAddress: z.object({
    addressLine1: z.string().min(5),
    addressLine2: z.string().optional(),
    city: z.string().min(2),
    postalCode: z.string().min(4),
    contactPhone: z.string().min(9),
  }).optional(),
  deliverySlotDate: z.string().min(1),
  deliverySlotTime: z.enum(['morning', 'afternoon', 'evening']),
  paymentMethod: z.enum(['cod', 'bank_transfer', 'online']),
  useLoyaltyPoints: z.boolean().optional(),
}).refine(data => data.addressId || data.newAddress?.addressLine1, {
  message: "Address is required",
  path: ["addressId"],
});

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const router = useRouter();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [slots, setSlots] = useState<{date: string, slots: string[]}[]>([]);
  const [deliveryFee, setDeliveryFee] = useState(250);
  
  const { register, handleSubmit, watch, formState: { errors }, setValue } = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      paymentMethod: 'cod',
      useLoyaltyPoints: false,
    }
  });

  const watchPayment = watch('paymentMethod');
  const watchPoints = watch('useLoyaltyPoints');
  const watchAddressId = watch('addressId');
  const watchSlotDate = watch('deliverySlotDate');
  const slotsForSelectedDate = slots.find(s => s.date === watchSlotDate)?.slots || ['morning', 'afternoon', 'evening'];

  const fetchSlots = useCallback(async () => {
    try {
      const today = new Date();
      const date = today.toISOString().split('T')[0];

      const [slotsRes, settingsRes] = await Promise.all([
        api.delivery.getSlots(date),
        api.delivery.getSettings(),
      ]);

      const feeFromSettings = Number(settingsRes?.data?.deliveryFee);
      if (!isNaN(feeFromSettings) && feeFromSettings >= 0) {
        setDeliveryFee(feeFromSettings);
      }

      const rawSlots = Array.isArray(slotsRes?.data) ? slotsRes.data : [];
      const groupedSlots = new Map<string, string[]>();
      rawSlots.forEach((slot: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) => {
        if (!slot?.date || !slot?.slot || slot?.available === false) return;
        const existing = groupedSlots.get(slot.date) || [];
        if (!existing.includes(slot.slot)) existing.push(slot.slot);
        groupedSlots.set(slot.date, existing);
      });

      const normalized = Array.from(groupedSlots.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([slotDate, daySlots]) => ({ date: slotDate, slots: daySlots }));

      if (normalized.length > 0) {
        setSlots(normalized);
        setValue('deliverySlotDate', normalized[0].date);
        setValue('deliverySlotTime', (normalized[0].slots[0] || 'morning') as 'morning' | 'afternoon' | 'evening');
      } else {
        const fallback = [0, 1, 2].map(i => {
          const d = new Date(today);
          d.setDate(d.getDate() + i);
          return {
            date: d.toISOString().split('T')[0],
            slots: ['morning', 'afternoon', 'evening']
          };
        });
        setSlots(fallback);
        setValue('deliverySlotDate', fallback[0].date);
        setValue('deliverySlotTime', 'morning');
      }
    } catch {
      // Slot loading failed — fallback dates are already set
    }
  }, [setValue]);

  useEffect(() => {
    if (!user) router.push('/login');
    if (items.length === 0) router.push('/cart');
    fetchSlots();
  }, [user, items, router, fetchSlots]);

  const pointsDiscount = watchPoints && user ? Math.min(user.loyaltyPoints || 0, subtotal) : 0;
  const total = subtotal - pointsDiscount + deliveryFee;

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (step < 3) {
      setStep(step + 1);
      return;
    }

    try {
      setLoading(true);
      const selectedAddress = values.addressId 
        ? user?.addresses?.find((a: Address) => a.id === values.addressId)
        : values.newAddress;

      const selectedContactPhone = selectedAddress && 'contactPhone' in selectedAddress
        ? selectedAddress.contactPhone
        : undefined;

      const deliveryAddress = {
        ...(selectedAddress || {}),
        contactPhone: selectedContactPhone || user?.phone || values.newAddress?.contactPhone || '',
      } as {
        addressLine1?: string;
        city?: string;
        contactPhone?: string;
        [key: string]: unknown;
      };

      if (!deliveryAddress?.addressLine1 || !deliveryAddress?.city || !deliveryAddress?.contactPhone) {
        throw new Error('Delivery address is required');
      }
        
      const orderData = {
        items: items.map(i => ({ productId: i.productId, quantity: i.quantity, weight: i.weight })),
        deliverySlot: { date: values.deliverySlotDate, slot: values.deliverySlotTime },
        deliveryAddress,
        paymentMethod: values.paymentMethod,
        loyaltyPointsToUse: watchPoints ? (user?.loyaltyPoints || 0) : 0
      };

      const orderRes = await api.orders.create(orderData);
      const orderId = orderRes.data?.id;

      if (!orderId) {
        throw new Error(orderRes.message || 'Failed to create order');
      }

      if (values.paymentMethod === 'online' && !ONLINE_PAYMENTS_ENABLED) {
        throw new Error('Online card payments are temporarily unavailable. Please select COD or bank transfer.');
      }

      if (values.paymentMethod === 'cod') {
        await api.payments.processCOD(orderId);
        await clearCart();
        router.push(`/checkout/success?orderId=${orderId}`);
      } else if (values.paymentMethod === 'online') {
        const onlineRes = await api.payments.processOnline(orderId);
        const checkoutUrl: string | undefined = onlineRes?.data?.checkoutUrl;
        const payherePayload: Record<string, string | number | boolean | null | undefined> | undefined = onlineRes?.data?.payherePayload;

        if (!checkoutUrl || !payherePayload) {
          throw new Error('Failed to initialize online payment gateway');
        }

        await clearCart();

        const form = document.createElement('form');
        form.method = 'POST';
        form.action = checkoutUrl;

        Object.entries(payherePayload).forEach(([key, value]) => {
          if (value === undefined || value === null || key === 'sandbox') return;
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = key;
          input.value = String(value);
          form.appendChild(input);
        });

        document.body.appendChild(form);
        form.submit();
      } else {
        await api.payments.processBankTransfer(orderId);
        await clearCart();
        router.push(`/checkout/success?orderId=${orderId}`);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Checkout failed';
      toast.error(message || 'Checkout failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="flex justify-between mb-8 border-b pb-4">
        {[1, 2, 3].map(s => (
          <div key={s} className={`flex items-center gap-2 ${step >= s ? 'text-primary' : 'text-muted-foreground'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step >= s ? 'border-primary bg-primary/10' : 'border-muted'}`}>
              {s}
            </div>
            <span className="font-semibold hidden sm:inline">
              {s === 1 ? 'Delivery' : s === 2 ? 'Review' : 'Payment'}
            </span>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="bg-card p-6 rounded-lg border">
        {step === 1 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold">1. Delivery Details</h2>
            
            <div className="space-y-4">
              <h3 className="font-medium">Select Address</h3>
              {user?.addresses && user.addresses.length > 0 && (
                <div className="space-y-2">
                  {user.addresses.map((a: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) => (
                    <label key={a.id} className="flex items-start gap-2 p-3 border rounded cursor-pointer hover:bg-muted/50">
                      <input type="radio" value={a.id} {...register('addressId')} className="mt-1" />
                      <div>
                        <p className="font-medium">{a.label}</p>
                        <p className="text-sm text-muted-foreground">{a.addressLine1}, {a.city}</p>
                      </div>
                    </label>
                  ))}
                  <label className="flex items-start gap-2 p-3 border rounded cursor-pointer hover:bg-muted/50">
                    <input type="radio" value="" {...register('addressId')} className="mt-1" />
                    <span className="font-medium">Add New Address</span>
                  </label>
                </div>
              )}
              
              {(!user?.addresses?.length || watchAddressId === '') && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 p-4 border rounded bg-muted/20">
                  <div className="space-y-2">
                    <Label>Address Line 1 *</Label>
                    <Input {...register('newAddress.addressLine1')} />
                    {errors.newAddress?.addressLine1 && <p className="text-sm text-destructive">{errors.newAddress.addressLine1.message || 'Address is required (min 5 chars)'}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>City *</Label>
                    <Input {...register('newAddress.city')} />
                    {errors.newAddress?.city && <p className="text-sm text-destructive">{errors.newAddress.city.message || 'City is required'}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Postal Code *</Label>
                    <Input {...register('newAddress.postalCode')} />
                    {errors.newAddress?.postalCode && <p className="text-sm text-destructive">{errors.newAddress.postalCode.message || 'Postal code is required'}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Contact Phone *</Label>
                    <Input {...register('newAddress.contactPhone')} />
                    {errors.newAddress?.contactPhone && <p className="text-sm text-destructive">{errors.newAddress.contactPhone.message || 'Phone number is required'}</p>}
                  </div>
                </div>
              )}
              {errors.addressId && <p className="text-sm text-destructive mt-2">{errors.addressId.message}</p>}
            </div>

            <div className="space-y-4">
              <h3 className="font-medium">Delivery Slot</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {slots.map((s, i) => (
                  <label key={i} className={`p-3 border rounded cursor-pointer text-center ${watch('deliverySlotDate') === s.date ? 'border-primary bg-primary/10' : ''}`}>
                    <input type="radio" value={s.date} {...register('deliverySlotDate')} className="hidden" />
                    <div className="font-medium">{new Date(s.date).toLocaleDateString('en-US', {weekday: 'short', month:'short', day:'numeric'})}</div>
                  </label>
                ))}
              </div>
              <div className="flex gap-4 mt-2">
                {slotsForSelectedDate.map(slot => (
                  <label key={slot} className={`px-4 py-2 border rounded cursor-pointer capitalize ${watch('deliverySlotTime') === slot ? 'border-primary bg-primary/10' : ''}`}>
                    <input type="radio" value={slot} {...register('deliverySlotTime')} className="hidden" />
                    {slot}
                  </label>
                ))}
              </div>
            </div>
            
            <Button type="submit" className="w-full bg-fresh">Continue to Review</Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold">2. Order Review</h2>
            <div className="space-y-4">
              {items.map(item => (
                <div key={`${item.productId}-${item.weight}`} className="flex justify-between items-center py-2 border-b">
                  <div>
                    <p className="font-medium">{item.productName_en}</p>
                    <p className="text-sm text-muted-foreground">{item.quantity} x {item.weight}</p>
                  </div>
                  <p>{formatPrice(item.unitPrice * item.quantity)}</p>
                </div>
              ))}
            </div>

            {user?.loyaltyPoints ? (
              <label className="flex items-center gap-2 p-4 border rounded bg-primary/5 cursor-pointer">
                <input type="checkbox" {...register('useLoyaltyPoints')} className="w-4 h-4" />
                <span>Use {user.loyaltyPoints} Loyalty Points (-{formatPrice(Math.min(user.loyaltyPoints, subtotal))})</span>
              </label>
            ) : null}

            <div className="space-y-2 bg-muted/20 p-4 rounded">
              <div className="flex justify-between"><span>Subtotal:</span> <span>{formatPrice(subtotal)}</span></div>
              <div className="flex justify-between"><span>Delivery Fee:</span> <span>{formatPrice(deliveryFee)}</span></div>
              {pointsDiscount > 0 && <div className="flex justify-between text-green-600"><span>Points Discount:</span> <span>-{formatPrice(pointsDiscount)}</span></div>}
              <div className="flex justify-between font-bold text-lg pt-2 border-t"><span>Total:</span> <span>{formatPrice(total)}</span></div>
            </div>

            <div className="flex gap-4">
              <Button type="button" variant="outline" onClick={() => setStep(1)} className="flex-1">Back</Button>
              <Button type="submit" className="flex-1 bg-fresh">Continue to Payment</Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold">3. Payment Method</h2>
            
            <div className="space-y-4">
              <label className={`flex items-start gap-3 p-4 border rounded cursor-pointer ${watchPayment === 'cod' ? 'border-primary bg-primary/10' : ''}`}>
                <input type="radio" value="cod" {...register('paymentMethod')} className="mt-1" />
                <div>
                  <p className="font-bold">Cash on Delivery</p>
                  <p className="text-sm text-muted-foreground">Pay when you receive your order.</p>
                </div>
              </label>
              
              <label className={`flex items-start gap-3 p-4 border rounded cursor-pointer ${watchPayment === 'bank_transfer' ? 'border-primary bg-primary/10' : ''}`}>
                <input type="radio" value="bank_transfer" {...register('paymentMethod')} className="mt-1" />
                <div>
                  <p className="font-bold">Bank Transfer</p>
                  <p className="text-sm text-muted-foreground">Upload transfer details after placing your order.</p>
                </div>
              </label>

              {ONLINE_PAYMENTS_ENABLED ? (
                <label className={`flex items-start gap-3 p-4 border rounded cursor-pointer ${watchPayment === 'online' ? 'border-primary bg-primary/10' : ''}`}>
                  <input type="radio" value="online" {...register('paymentMethod')} className="mt-1" />
                  <div>
                    <p className="font-bold">Pay Online (Card)</p>
                    <p className="text-sm text-muted-foreground">Secure card payment via Payhere checkout.</p>
                  </div>
                </label>
              ) : (
                <div className="p-4 border rounded bg-muted/40 text-sm text-muted-foreground">
                  Online card payments are temporarily unavailable.
                </div>
              )}
            </div>

            <div className="flex gap-4 pt-4">
              <Button type="button" variant="outline" onClick={() => setStep(2)} className="flex-1" disabled={loading}>Back</Button>
              <Button type="submit" className="flex-1 bg-fresh" disabled={loading}>
                {loading ? 'Processing...' : `Confirm & Pay ${formatPrice(total)}`}
              </Button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
