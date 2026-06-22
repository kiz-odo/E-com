'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/app/lib/api';
import { useLanguage } from '@/app/context/LanguageContext';
import { formatPrice, getOrderStatusColor, getOrderStatusLabel, formatDate } from '@/app/lib/utils';
import { Order } from '@/app/types';

export default function OrdersPage() {
  const { t, lang } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await api.orders.getHistory();
        if (res.success === false) {
          setOrders([]);
          setErrorMessage(res.message || t('common.error'));
          return;
        }

        setErrorMessage(null);
        setOrders(Array.isArray(res.data) ? (res.data as Order[]) : []);
      } catch (e) {
        setOrders([]);
        setErrorMessage(e instanceof Error ? e.message : t('common.error'));
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [t]);

  if (loading) return <div>{t('common.loading')}</div>;

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">{t('profile.orders')}</h2>

      {errorMessage && (
        <p className="text-sm text-destructive mb-4">{errorMessage}</p>
      )}
      
      {orders.length === 0 ? (
        <p className="text-muted-foreground">You have no orders yet.</p>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <div key={order.id} className="border rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <Link href={`/profile/orders/${order.id}`} className="font-bold hover:underline mb-1 block">
                  Order #{order.id}
                </Link>
                <p className="text-sm text-muted-foreground">{formatDate(order.createdAt)} • {order.items?.length || 0} items</p>
              </div>
              <div className="flex items-center gap-4">
                <span className={`px-2 py-1 rounded text-xs font-medium uppercase ${getOrderStatusColor(order.status)}`}>
                  {getOrderStatusLabel(order.status, lang)}
                </span>
                <span className="font-bold">{formatPrice(order.totalAmount)}</span>
                <Link href={`/profile/orders/${order.id}`} className="text-primary text-sm hover:underline">
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
