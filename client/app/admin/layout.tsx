'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isUnauthorized = !loading && (!user || user.role !== 'admin');

  useEffect(() => {
    if (isUnauthorized) {
      router.replace('/');
    }
  }, [isUnauthorized, router]);

  if (loading) return <div className="p-8">Loading admin...</div>;
  if (isUnauthorized) return <div className="p-8 text-sm text-muted-foreground">Redirecting...</div>;

  const navItems = [
    { label: 'Dashboard', href: '/admin' },
    { label: 'Products', href: '/admin/products' },
    { label: 'Categories', href: '/admin/categories' },
    { label: 'Combos', href: '/admin/combos' },
    { label: 'Orders', href: '/admin/orders' },
    { label: 'Reviews', href: '/admin/reviews' },
    { label: 'Users', href: '/admin/users' },
    { label: 'Coupons', href: '/admin/coupons' },
    { label: 'Delivery', href: '/admin/delivery' },
    { label: 'Analytics', href: '/admin/analytics' },
    { label: 'Settings', href: '/admin/settings' },
  ];

  return (
    <div className="flex h-screen bg-muted/20">
      <aside className="hidden w-64 bg-card border-r flex-col md:flex">
        <div className="p-4 border-b">
          <h2 className="text-xl font-bold text-primary">Admin Panel</h2>
        </div>
        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {navItems.map(item => (
            <Link 
              key={item.href} 
              href={item.href}
              className={`block px-4 py-2 rounded-md ${pathname === item.href ? 'bg-primary text-primary-foreground font-medium' : 'hover:bg-muted'}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t">
          <Link href="/" className="text-sm text-primary hover:underline">← Back to Shop</Link>
        </div>
      </aside>
      
      <main className="flex-1 overflow-y-auto p-8">
        {children}
      </main>
    </div>
  );
}
