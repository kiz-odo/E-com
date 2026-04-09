'use client';

import React, { useEffect, useState } from 'react';
import api from '@/app/lib/api';

type AdminOrder = {
  id: string;
  createdAt: string;
  userName: string;
  status: string;
  totalAmount: number;
};

const ORDER_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString();
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadOrders = async () => {
      setLoading(true);
      setError(null);

      const res = await api.orders.getAllAdmin() as { data?: AdminOrder[]; message?: string };
      if (Array.isArray(res.data)) {
        setOrders(res.data);
      } else {
        setError(typeof res.message === 'string' ? res.message : 'Failed to load orders');
      }

      setLoading(false);
    };

    void loadOrders();
  }, []);

  const handleStatusChange = async (orderId: string, currentStatus: string, nextStatus: string) => {
    if (currentStatus === nextStatus) return;

    setUpdatingOrderId(orderId);
    setError(null);

    const res = await api.put(`/orders/${orderId}/status`, { status: nextStatus });

    if (res.success) {
      setOrders(prev => prev.map(order => (
        order.id === orderId ? { ...order, status: nextStatus } : order
      )));
    } else {
      setError(typeof res.message === 'string' ? res.message : 'Failed to update order status');
    }

    setUpdatingOrderId(null);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Orders Management</h1>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </div>
      )}
      
      <div className="bg-card border rounded-lg overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-muted">
            <tr>
              <th className="p-4 font-medium">Order ID</th>
              <th className="p-4 font-medium">Date</th>
              <th className="p-4 font-medium">Customer</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 font-medium">Total</th>
              <th className="p-4 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-muted-foreground">Loading orders...</td>
              </tr>
            )}
            {orders.map(o => (
              <tr key={o.id} className="border-t hover:bg-muted/50">
                <td className="p-4 font-mono text-sm">{o.id}</td>
                <td className="p-4">{formatDate(o.createdAt)}</td>
                <td className="p-4">{o.userName}</td>
                <td className="p-4 capitalize">{o.status}</td>
                <td className="p-4">Rs. {o.totalAmount}</td>
                <td className="p-4">
                  <select
                    className="border rounded p-1 text-sm bg-background text-foreground"
                    value={o.status}
                    disabled={updatingOrderId === o.id}
                    onChange={(event) => {
                      void handleStatusChange(o.id, o.status, event.target.value);
                    }}
                  >
                    {ORDER_STATUSES.map(status => (
                      <option key={status.value} value={status.value}>{status.label}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
            {!loading && orders.length === 0 && (
              <tr><td colSpan={6} className="p-4 text-center text-muted-foreground">No orders found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
