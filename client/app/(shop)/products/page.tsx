'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import api from '@/app/lib/api';
import { Product } from '@/app/types';
import { useLanguage } from '@/app/context/LanguageContext';
import { ProductCard } from '@/components/product-card';
import { LoadingSkeletons } from '@/components/loading-skeletons';
import { EmptyStates } from '@/components/empty-states';
import { SearchAutocomplete } from '@/components/search-autocomplete';

function ProductsPageContent() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const searchParamsKey = searchParams.toString();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const qs: Record<string, string> = { page: page.toString() };
        searchParams.forEach((val, key) => {
          qs[key] = val;
        });
        const res = await api.products.getAll(qs);

        const data = res?.data as Product[] | { products?: Product[]; pagination?: { totalPages?: number } } | undefined;
        const productsFromData = Array.isArray(data)
          ? data
          : Array.isArray(data?.products)
            ? data.products
            : [];

        const paginationFromRoot = (res as { pagination?: { totalPages?: number } } | undefined)?.pagination;
        const paginationFromData = !Array.isArray(data) ? data?.pagination : undefined;

        setProducts(productsFromData);
        setTotalPages(paginationFromRoot?.totalPages || paginationFromData?.totalPages || 1);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [searchParamsKey, page, searchParams]);

  return (
    <div className="flex flex-col md:flex-row gap-6">
      <aside className="w-full md:w-64 shrink-0 space-y-6">
        <div>
          <h3 className="text-lg font-semibold mb-3">Search</h3>
          <SearchAutocomplete />
        </div>
      </aside>
      
      <main className="flex-1">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">{t('nav.products')}</h1>
        </div>

        {loading ? (
          <LoadingSkeletons />
        ) : products.length === 0 ? (
          <EmptyStates message={t('common.no_results')} />
        ) : (
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map(p => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            {totalPages > 1 && (
              <div className="flex justify-center mt-8 gap-2">
                <button 
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                  className="px-4 py-2 border rounded disabled:opacity-50"
                >
                  Prev
                </button>
                <span className="px-4 py-2">Page {page} of {totalPages}</span>
                <button 
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                  className="px-4 py-2 border rounded disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="min-h-[50vh]" />}>
      <ProductsPageContent />
    </Suspense>
  );
}
