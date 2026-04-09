'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import { useLanguage } from '@/app/context/LanguageContext';

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();

  if (loading) return <div className="p-8 text-center">{t('common.loading')}</div>;
  if (!user) {
    if (typeof window !== 'undefined') router.push('/login');
    return null;
  }

  const links = [
    { href: '/profile', label: t('profile.settings') },
    { href: '/profile/orders', label: t('profile.orders') },
    { href: '/profile/wishlist', label: t('profile.wishlist') },
  ];

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <h1 className="text-3xl font-bold mb-8">My Account</h1>
      <div className="flex flex-col md:flex-row gap-8">
        <aside className="w-full md:w-64 shrink-0">
          <nav className="flex flex-col gap-2">
            {links.map(l => (
              <Link 
                key={l.href} 
                href={l.href}
                className={`p-3 rounded-md hover:bg-muted ${pathname === l.href ? 'bg-primary/10 text-primary font-medium' : ''}`}
              >
                {l.label}
              </Link>
            ))}
            <button 
              className="p-3 rounded-md hover:bg-destructive/10 text-destructive text-left mt-4"
              onClick={async () => {
                await logout();
                router.push('/');
              }}
            >
              {t('auth.logout')}
            </button>
          </nav>
        </aside>
        <main className="flex-1 bg-card border rounded-lg p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
