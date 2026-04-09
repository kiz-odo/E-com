'use client';

import React from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle>Admin Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Core settings are currently managed in dedicated modules such as Delivery and Coupons.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/products">
              <Button variant="outline">Products</Button>
            </Link>
            <Link href="/admin/delivery">
              <Button variant="outline">Delivery Settings</Button>
            </Link>
            <Link href="/admin/coupons">
              <Button variant="outline">Coupon Rules</Button>
            </Link>
            <Link href="/admin/combos">
              <Button variant="outline">Combo Deals</Button>
            </Link>
            <Link href="/admin/reviews">
              <Button variant="outline">Review Moderation</Button>
            </Link>
            <Link href="/admin/users">
              <Button variant="outline">User Roles</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
