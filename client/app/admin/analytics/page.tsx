'use client';

import React, { useEffect, useState } from 'react';
import api from '@/app/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type RevenueData = {
  totalRevenue?: number;
  totalOrders?: number;
  avgOrderValue?: number;
  growthRate?: number;
};

type FinancialData = {
  cancellationRate?: number;
  pendingBankTransfers?: number;
  pendingBankTransferAmount?: number;
  loyaltyPointsOutstanding?: number;
};

type ProductSummary = {
  totalProducts?: number;
  activeProducts?: number;
  neverOrdered?: Array<{ id: string; name: string; stock: number }>;
};

type CustomerData = {
  totalCustomers?: number;
  returningCustomers?: number;
  retentionRate?: number;
};

export default function AdminAnalyticsPage() {
  const [revenue, setRevenue] = useState<RevenueData | null>(null);
  const [financial, setFinancial] = useState<FinancialData | null>(null);
  const [products, setProducts] = useState<ProductSummary | null>(null);
  const [customers, setCustomers] = useState<CustomerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = async () => {
    setLoading(true);
    setError(null);

    try {
      const [revenueRes, financialRes, productRes, customerRes] = await Promise.all([
        api.get<RevenueData>('/analytics/revenue?period=daily&days=30'),
        api.get<FinancialData>('/analytics/financial'),
        api.get<ProductSummary>('/analytics/products'),
        api.get<CustomerData>('/analytics/customers'),
      ]);

      if (!revenueRes.data || !financialRes.data || !productRes.data || !customerRes.data) {
        throw new Error('Failed to load analytics data');
      }

      setRevenue(revenueRes.data);
      setFinancial(financialRes.data);
      setProducts(productRes.data);
      setCustomers(customerRes.data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load analytics';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAnalytics();
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Analytics</h1>

      {error && (
        <Card className="border-destructive/40">
          <CardContent className="pt-6 flex items-center justify-between gap-3">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" onClick={loadAnalytics}>Retry</Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">30-Day Revenue</CardTitle></CardHeader>
          <CardContent className="text-2xl font-bold">{loading ? '...' : `Rs. ${(revenue?.totalRevenue ?? 0).toLocaleString()}`}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">30-Day Orders</CardTitle></CardHeader>
          <CardContent className="text-2xl font-bold">{loading ? '...' : revenue?.totalOrders ?? 0}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Retention Rate</CardTitle></CardHeader>
          <CardContent className="text-2xl font-bold">{loading ? '...' : `${customers?.retentionRate ?? 0}%`}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Cancellation Rate</CardTitle></CardHeader>
          <CardContent className="text-2xl font-bold">{loading ? '...' : `${financial?.cancellationRate ?? 0}%`}</CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue Health</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Average Order Value</span>
              <span className="font-semibold">Rs. {(revenue?.avgOrderValue ?? 0).toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Growth Rate</span>
              <span className="font-semibold">{revenue?.growthRate ?? 0}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Pending Bank Transfers</span>
              <span className="font-semibold">{financial?.pendingBankTransfers ?? 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Pending Amount</span>
              <span className="font-semibold">Rs. {(financial?.pendingBankTransferAmount ?? 0).toLocaleString()}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Catalog Health</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Total Products</span>
              <span className="font-semibold">{products?.totalProducts ?? 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Active Products</span>
              <span className="font-semibold">{products?.activeProducts ?? 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Never Ordered Products</span>
              <span className="font-semibold">{products?.neverOrdered?.length ?? 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Loyalty Outstanding</span>
              <span className="font-semibold">{financial?.loyaltyPointsOutstanding ?? 0} pts</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Never Ordered Products</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading product insights...</p>
          ) : (products?.neverOrdered?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">Great news. Every active product has at least one order.</p>
          ) : (
            <div className="space-y-2">
              {(products?.neverOrdered ?? []).slice(0, 10).map(product => (
                <div key={product.id} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                  <span className="text-sm font-medium">{product.name}</span>
                  <span className="text-sm text-muted-foreground">Stock: {product.stock}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
