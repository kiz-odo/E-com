'use client';

import React, { useEffect, useState } from 'react';
import api from '@/app/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type DashboardOrder = {
  id: string;
  customerName?: string;
  total?: number;
  status?: string;
  createdAt?: string;
};

type LowStockProduct = {
  id: string;
  name_en?: string;
  stock?: number;
};

type DashboardData = {
  todayOrders?: number;
  todayRevenue?: number;
  pendingOrders?: number;
  totalUsers?: number;
  recentOrders?: DashboardOrder[];
  lowStockProducts?: LowStockProduct[];
};

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await api.fetchWithAuth('/admin/dashboard') as { data?: DashboardData };
      setStats(res?.data ?? {});
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load dashboard data';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  const ordersToday = stats?.todayOrders ?? 0;
  const revenueToday = stats?.todayRevenue ?? 0;
  const pendingOrders = stats?.pendingOrders ?? 0;
  const activeUsers = stats?.totalUsers ?? 0;
  const recentOrders = stats?.recentOrders ?? [];
  const lowStockProducts = stats?.lowStockProducts ?? [];

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Dashboard Overview</h1>

      {error && (
        <Card className="border-destructive/40">
          <CardContent className="pt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" onClick={loadDashboard}>Retry</Button>
          </CardContent>
        </Card>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Orders Today</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{loading ? '...' : ordersToday}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Revenue Today</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{loading ? '...' : `Rs. ${revenueToday.toLocaleString()}`}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Pending Orders</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{loading ? '...' : pendingOrders}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Active Users</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{loading ? '...' : activeUsers}</div></CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader><CardTitle>Recent Orders</CardTitle></CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-sm text-muted-foreground">Loading recent orders...</div>
            ) : recentOrders.length === 0 ? (
              <div className="text-sm text-muted-foreground">No recent orders found.</div>
            ) : (
              <div className="space-y-3">
                {recentOrders.map(order => (
                  <div key={order.id} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                    <div>
                      <p className="text-sm font-medium">#{order.id.slice(0, 8)}</p>
                      <p className="text-xs text-muted-foreground">{order.customerName || 'Customer'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">Rs. {(order.total ?? 0).toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground capitalize">{order.status || 'pending'}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader><CardTitle>Low Stock Alerts</CardTitle></CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-sm text-muted-foreground">Loading low stock items...</div>
            ) : lowStockProducts.length === 0 ? (
              <div className="text-sm text-muted-foreground">No low stock alerts right now.</div>
            ) : (
              <div className="space-y-3">
                {lowStockProducts.map(product => (
                  <div key={product.id} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                    <p className="text-sm font-medium">{product.name_en || 'Unnamed product'}</p>
                    <p className="text-sm text-destructive font-semibold">Stock: {product.stock ?? 0}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
