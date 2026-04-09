'use client';

import { useEffect, useState } from 'react';
import { Product } from '@/app/types';
import { useAuth } from '@/app/context/AuthContext';
import { useLanguage } from '@/app/context/LanguageContext';
import ProductCard from '@/components/product-card';
import api from '@/app/lib/api';
import Link from 'next/link';

export default function WishlistPage() {
    const { user } = useAuth();
    const { t } = useLanguage();
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) { setLoading(false); return; }
        api.get<{ products: Product[] }>('/wishlist').then(res => {
            if (res.data?.products) setProducts(res.data.products);
            setLoading(false);
        });
    }, [user]);

    if (!user) {
        return (
            <div className="container">
                <div className="empty-state" style={{ padding: 'var(--space-20) 0' }}>
                    <div style={{ fontSize: '5rem', marginBottom: 'var(--space-4)' }}>❤️</div>
                    <h2 className="empty-state-title">{t('Login to view your wishlist', 'පැතුම් ලැයිස්තුව බැලීමට ලොග් වන්න')}</h2>
                    <Link href="/login" className="btn btn-primary btn-lg" style={{ marginTop: 'var(--space-4)' }}>Login</Link>
                </div>
            </div>
        );
    }

    if (loading) return <div className="spinner" />;

    return (
        <div className="container">
            <div className="page-header">
                <h1 className="page-title">❤️ {t('My Wishlist', 'මගේ පැතුම් ලැයිස්තුව')}</h1>
                <p style={{ color: 'var(--color-text-secondary)', marginTop: 'var(--space-2)' }}>
                    {products.length} {t('items saved', 'අයිතම සුරකින ලදී')}
                </p>
            </div>
            {products.length === 0 ? (
                <div className="empty-state">
                    <div style={{ fontSize: '5rem', marginBottom: 'var(--space-4)' }}>💚</div>
                    <h3 className="empty-state-title">{t('No items in wishlist', 'පැතුම් ලැයිස්තුවේ අයිතම නැත')}</h3>
                    <Link href="/products" className="btn btn-primary" style={{ marginTop: 'var(--space-4)' }}>Browse Products</Link>
                </div>
            ) : (
                <div className="grid-products" style={{ paddingBottom: 'var(--space-16)' }}>
                    {products.map(p => <ProductCard key={p.id} product={p} />)}
                </div>
            )}
        </div>
    );
}
