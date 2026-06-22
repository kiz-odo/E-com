'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Eye, X } from 'lucide-react';
import { resolveProductImageUrl } from '@/app/lib/utils';

interface RecentProduct {
    id: string;
    name_en: string;
    name_si: string;
    basePrice: number;
    imageUrl?: string;
    viewedAt: number;
}

const STORAGE_KEY = 'veggie-recently-viewed';
const MAX_ITEMS = 10;

/**
 * Track a product view in localStorage.
 * Call this from product detail pages.
 */
export function trackProductView(product: {
    id: string;
    name_en: string;
    name_si: string;
    basePrice: number;
    imageUrl?: string;
}) {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        const items: RecentProduct[] = stored ? JSON.parse(stored) : [];

        // Remove if already exists, add to front
        const filtered = items.filter(p => p.id !== product.id);
        filtered.unshift({
            ...product,
            viewedAt: Date.now(),
        });

        // Keep only MAX_ITEMS
        localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered.slice(0, MAX_ITEMS)));
    } catch { /* localStorage unavailable */ }
}

/**
 * Get recently viewed products from localStorage.
 */
export function getRecentlyViewed(): RecentProduct[] {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch {
        return [];
    }
}

/**
 * Recently Viewed Products component — shows a horizontal scrollable list.
 */
export function RecentlyViewed() {
    const [items, setItems] = useState<RecentProduct[]>([]);

    useEffect(() => {
        setItems(getRecentlyViewed());
    }, []);

    if (items.length === 0) return null;

    const removeItem = (id: string) => {
        const updated = items.filter(p => p.id !== id);
        setItems(updated);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    };

    return (
        <section className="py-6">
            <div className="flex items-center gap-2 mb-4">
                <Eye className="h-5 w-5 text-muted-foreground" />
                <h2 className="text-lg font-semibold">Recently Viewed</h2>
                <span className="text-sm text-muted-foreground">/ මෑතකදී බැලූ</span>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-thin">
                {items.map((product) => (
                    <div
                        key={product.id}
                        className="relative flex-shrink-0 w-36 group"
                    >
                        <button
                            onClick={(e) => { e.preventDefault(); removeItem(product.id); }}
                            className="absolute -top-1 -right-1 z-10 bg-background border rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                            aria-label={`Remove ${product.name_en} from recently viewed`}
                        >
                            <X className="h-3 w-3" />
                        </button>

                        <Link href={`/products/${product.id}`} className="block">
                            <div className="bg-muted rounded-lg overflow-hidden aspect-square mb-2">
                                {product.imageUrl ? (
                                    <Image
                                        src={resolveProductImageUrl(product.imageUrl)}
                                        alt={product.name_en}
                                        width={144}
                                        height={144}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-3xl">
                                        🥬
                                    </div>
                                )}
                            </div>
                            <p className="text-sm font-medium truncate">{product.name_en}</p>
                            <p className="text-xs text-muted-foreground truncate">{product.name_si}</p>
                            <p className="text-sm font-bold text-green-600">LKR {product.basePrice}</p>
                        </Link>
                    </div>
                ))}
            </div>
        </section>
    );
}
