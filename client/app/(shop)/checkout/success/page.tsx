'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 text-center">
      <CheckCircle2 className="w-20 h-20 text-fresh mb-6" />
      <h1 className="text-4xl font-bold mb-4">Order Confirmed!</h1>
      <p className="text-lg text-muted-foreground mb-2">Thank you for your purchase.</p>
      {orderId && (
        <p className="text-sm p-3 bg-muted rounded-md mb-8">
          Order ID: <span className="font-mono font-bold text-foreground">{orderId}</span>
        </p>
      )}
      
      <div className="flex flex-col sm:flex-row gap-4">
        <Link href={`/profile/orders/${orderId}`}>
          <Button className="w-full sm:w-auto bg-fresh hover:bg-fresh/90" size="lg">
            Track Order
          </Button>
        </Link>
        <Link href="/products">
          <Button variant="outline" className="w-full sm:w-auto" size="lg">
            Continue Shopping
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <CheckoutSuccessContent />
    </Suspense>
  );
}
