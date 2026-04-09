'use client';

import React, { useEffect, useState } from 'react';
import api from '@/app/lib/api';
import { useLanguage } from '@/app/context/LanguageContext';
import { ProductCard } from '@/components/product-card';
import { Product } from '@/app/types';
import { useAuth } from '@/app/context/AuthContext';

export default function WishlistPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchWishlist();
  }, [user]);

  const fetchWishlist = async () => {
    try {
      const res = await api.wishlist.get();
      setProducts(res.data?.products || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>{t('common.loading')}</div>;

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">{t('profile.wishlist')}</h2>
      
      {products.length === 0 ? (
        <p className="text-muted-foreground">Your wishlist is empty.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map(p => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
