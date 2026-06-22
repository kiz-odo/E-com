'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/app/context/CartContext';
import { useLanguage } from '@/app/context/LanguageContext';
import api from '@/app/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatPrice, resolveProductImageUrl } from '@/app/lib/utils';
import Image from 'next/image';

export default function CartPage() {
  const { items, subtotal, removeItem, updateQuantity } = useCart();
  const { t, lang } = useLanguage();
  const router = useRouter();
  
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const deliveryFee = 250; // Mock or fetch from /api/delivery/config
  const total = subtotal - discount + deliveryFee;

  const handleApplyCoupon = async () => {
    try {
      const res = await api.coupons.validate(couponCode, subtotal);
      setDiscount(res.data?.discount || 0);
      alert('Coupon applied!');
    } catch (err: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) {
      alert(err.message || 'Invalid coupon');
    }
  };

  if (items.length === 0) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold mb-4">{t('cart.empty')}</h2>
        <Link href="/products">
          <Button className="bg-fresh hover:bg-fresh/90">Start Shopping</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">{t('nav.cart')}</h1>
      
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {items.map(item => (
            <div key={`${item.productId}-${item.weight}`} className="flex items-center gap-4 bg-card border rounded-lg p-4">
              <div className="relative w-20 h-20 bg-muted rounded">
                <Image
                  src={resolveProductImageUrl(item.image)}
                  alt={item.productName_en}
                  fill
                  sizes="80px"
                  className="object-cover rounded"
                />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">{lang === 'si' ? item.productName_si : item.productName_en}</h3>
                <p className="text-sm text-muted-foreground">{item.weight} • {formatPrice(item.unitPrice)}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => updateQuantity(item.productId, item.quantity - 1, item.weight)} className="w-8 h-8 rounded border flex items-center justify-center">-</button>
                <span className="w-6 text-center">{item.quantity}</span>
                <button onClick={() => updateQuantity(item.productId, item.quantity + 1, item.weight)} className="w-8 h-8 rounded border flex items-center justify-center">+</button>
              </div>
              <div className="text-right min-w-25 font-medium">
                {formatPrice(item.unitPrice * item.quantity)}
              </div>
              <button onClick={() => removeItem(item.productId, item.weight)} className="text-destructive text-sm ml-2">Remove</button>
            </div>
          ))}
        </div>
        
        <div className="bg-card border rounded-lg p-6 space-y-6 h-fit">
          <h3 className="text-xl font-bold">Order Summary</h3>
          
          <div className="flex gap-2">
            <Input 
              placeholder="Coupon Code" 
              value={couponCode} 
              onChange={e => setCouponCode(e.target.value)} 
            />
            <Button variant="outline" onClick={handleApplyCoupon}>Apply</Button>
          </div>
          
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>{t('cart.subtotal')}</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span>
                <span>-{formatPrice(discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span>{formatPrice(deliveryFee)}</span>
            </div>
            <div className="pt-4 border-t flex justify-between font-bold text-lg">
              <span>{t('cart.total')}</span>
              <span>{formatPrice(total)}</span>
            </div>
          </div>
          
          <Button 
            className="w-full bg-fresh hover:bg-fresh/90" 
            size="lg"
            onClick={() => router.push('/checkout')}
          >
            {t('cart.checkout')}
          </Button>
        </div>
      </div>
    </div>
  );
}
