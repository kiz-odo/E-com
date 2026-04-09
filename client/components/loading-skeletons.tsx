'use client';

/**
 * Reusable skeleton/loading components for better UX.
 * Shows placeholder UI while content is loading.
 */

interface SkeletonProps {
    className?: string;
    width?: string;
    height?: string;
}

export function Skeleton({ className = '', width, height }: SkeletonProps) {
    return (
        <div
            className={`animate-pulse rounded bg-gray-200 dark:bg-gray-700 ${className}`}
            style={{ width, height }}
            role="status"
            aria-label="Loading..."
        />
    );
}

export function ProductCardSkeleton() {
    return (
        <div className="card" style={{ padding: '1rem' }} aria-busy="true" aria-label="Loading product">
            <Skeleton height="200px" className="w-full rounded-lg mb-3" />
            <Skeleton height="1rem" width="80%" className="mb-2" />
            <Skeleton height="0.875rem" width="60%" className="mb-3" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Skeleton height="1.25rem" width="4rem" />
                <Skeleton height="2rem" width="6rem" className="rounded-full" />
            </div>
        </div>
    );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
    return (
        <div className="product-grid" role="status" aria-label="Loading products">
            {Array.from({ length: count }).map((_, i) => (
                <ProductCardSkeleton key={i} />
            ))}
        </div>
    );
}

export function LoadingSkeletons() {
    return <ProductGridSkeleton />;
}

export function CategorySkeleton() {
    return (
        <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto', padding: '1rem 0' }}>
            {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} style={{ minWidth: '120px', textAlign: 'center' }}>
                    <Skeleton height="80px" width="80px" className="rounded-full mx-auto mb-2" />
                    <Skeleton height="0.875rem" width="80px" className="mx-auto" />
                </div>
            ))}
        </div>
    );
}

export function OrderCardSkeleton() {
    return (
        <div className="card" style={{ padding: '1.5rem' }} aria-busy="true">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <Skeleton height="1rem" width="8rem" />
                <Skeleton height="1.5rem" width="5rem" className="rounded-full" />
            </div>
            <Skeleton height="0.875rem" width="60%" className="mb-2" />
            <Skeleton height="0.875rem" width="40%" className="mb-3" />
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Skeleton height="1rem" width="5rem" />
                <Skeleton height="2rem" width="6rem" className="rounded" />
            </div>
        </div>
    );
}

export function CartItemSkeleton() {
    return (
        <div style={{ display: 'flex', gap: '1rem', padding: '1rem', borderBottom: '1px solid #eee' }}>
            <Skeleton height="80px" width="80px" className="rounded" />
            <div style={{ flex: 1 }}>
                <Skeleton height="1rem" width="70%" className="mb-2" />
                <Skeleton height="0.875rem" width="40%" className="mb-2" />
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Skeleton height="2rem" width="6rem" className="rounded" />
                    <Skeleton height="1rem" width="4rem" />
                </div>
            </div>
        </div>
    );
}

export function ProfileSkeleton() {
    return (
        <div className="card" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', marginBottom: '2rem' }}>
                <Skeleton height="80px" width="80px" className="rounded-full" />
                <div>
                    <Skeleton height="1.25rem" width="10rem" className="mb-2" />
                    <Skeleton height="0.875rem" width="15rem" />
                </div>
            </div>
            <Skeleton height="0.875rem" width="100%" className="mb-2" />
            <Skeleton height="0.875rem" width="80%" className="mb-2" />
            <Skeleton height="0.875rem" width="60%" />
        </div>
    );
}

export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
    return (
        <div role="status" aria-label="Loading table">
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: '0.5rem', padding: '1rem' }}>
                {Array.from({ length: cols }).map((_, i) => (
                    <Skeleton key={`h-${i}`} height="1rem" />
                ))}
            </div>
            {Array.from({ length: rows }).map((_, r) => (
                <div key={r} style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: '0.5rem', padding: '0.75rem 1rem', borderBottom: '1px solid #f0f0f0' }}>
                    {Array.from({ length: cols }).map((_, c) => (
                        <Skeleton key={`${r}-${c}`} height="0.875rem" />
                    ))}
                </div>
            ))}
        </div>
    );
}

/**
 * Full-page loading spinner
 */
export function PageLoader() {
    return (
        <div
            style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                minHeight: '50vh', flexDirection: 'column', gap: '1rem',
            }}
            role="status"
            aria-label="Loading page"
        >
            <div className="spinner" />
            <p style={{ color: '#666', fontSize: '0.875rem' }}>Loading...</p>
        </div>
    );
}
