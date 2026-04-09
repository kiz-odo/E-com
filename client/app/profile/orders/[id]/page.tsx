'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/app/lib/api';
import { useLanguage } from '@/app/context/LanguageContext';
import { formatPrice, getOrderStatusColor, getOrderStatusLabel, formatDate } from '@/app/lib/utils';
import { Button } from '@/components/ui/button';

export default function OrderDetailPage() {
  const { id } = useParams();
  const { t, lang } = useLanguage();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) fetchOrder();
  }, [id]);

  const fetchOrder = async () => {
    try {
      const res = await api.orders.getById(id as string);
      setOrder(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>{t('common.loading')}</div>;
  if (!order) return <div>Order not found.</div>;

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold mb-2">Order #{order.id}</h2>
          <p className="text-muted-foreground">Placed on {formatDate(order.createdAt)}</p>
        </div>
        <span className={`px-3 py-1 rounded text-sm font-medium uppercase ${getOrderStatusColor(order.status)}`}>
          {getOrderStatusLabel(order.status, lang)}
        </span>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h3 className="font-bold text-lg border-b pb-2">Items</h3>
          {order.items?.map((item: any /* eslint-disable-line @typescript-eslint/no-explicit-any */, i: number) => (
            <div key={i} className="flex justify-between items-center py-2">
              <div>
                <p className="font-medium">{lang === 'si' ? item.productName_si : item.productName_en}</p>
                <p className="text-sm text-muted-foreground">{item.quantity} x {item.weight}</p>
              </div>
              <p>{formatPrice(item.totalPrice)}</p>
            </div>
          ))}
          
          <div className="space-y-1 bg-muted/20 p-4 rounded mt-4">
            <div className="flex justify-between text-sm"><span>Subtotal:</span> <span>{formatPrice(order.subtotal)}</span></div>
            <div className="flex justify-between text-sm"><span>Delivery Fee:</span> <span>{formatPrice(order.deliveryFee)}</span></div>
            {order.loyaltyPointsDiscount > 0 && <div className="flex justify-between text-sm text-green-600"><span>Points Discount:</span> <span>-{formatPrice(order.loyaltyPointsDiscount)}</span></div>}
            <div className="flex justify-between font-bold pt-2 border-t mt-2"><span>Total:</span> <span>{formatPrice(order.totalAmount)}</span></div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <h3 className="font-bold text-lg border-b pb-2">Delivery Details</h3>
            <p className="font-medium">{order.deliverySlot?.date} ({order.deliverySlot?.slot})</p>
            <p className="text-sm text-muted-foreground">
              {order.deliveryAddress?.addressLine1}, {order.deliveryAddress?.city}
            </p>
            <p className="text-sm text-muted-foreground mt-1">Contact: {order.deliveryAddress?.contactPhone}</p>
          </div>

          <div className="space-y-2">
            <h3 className="font-bold text-lg border-b pb-2">Payment</h3>
            <p className="capitalize">{order.paymentMethod.replace('_', ' ')} - <span className="font-medium">{order.paymentStatus}</span></p>
          </div>

          <div className="flex gap-4">
            <Button variant="outline" className="flex-1">Download Invoice</Button>
            {['pending', 'confirmed'].includes(order.status) && (
              <Button variant="destructive" className="flex-1">Cancel Order</Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
