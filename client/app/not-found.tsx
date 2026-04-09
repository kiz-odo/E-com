import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 text-center">
      <h1 className="text-9xl font-bold text-fresh opacity-20">404</h1>
      <h2 className="text-3xl font-bold mb-4 mt-[-60px]">Oops! Page Not Found</h2>
      <p className="text-lg text-muted-foreground mb-8 max-w-md">
        We can&apos;t seem to find the page you&apos;re looking for. It might have been removed or the link is incorrect.
      </p>
      
      <Link href="/">
        <Button className="bg-fresh hover:bg-fresh/90" size="lg">
          Back to Home
        </Button>
      </Link>
      
      <div className="mt-16">
        <h3 className="text-xl font-medium mb-6">In the meantime, check out our fresh categories</h3>
        <div className="flex gap-4 justify-center">
          <Link href="/products?category=vegetables" className="px-6 py-3 border rounded-lg hover:border-fresh hover:text-fresh transition-colors">Vegetables</Link>
          <Link href="/products?category=fruits" className="px-6 py-3 border rounded-lg hover:border-fresh hover:text-fresh transition-colors">Fruits</Link>
        </div>
      </div>
    </div>
  );
}
