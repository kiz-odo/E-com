'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import api from '@/app/lib/api';
import { Product } from '@/app/types';
import { ProductCard } from '@/components/product-card';
import { SearchAutocomplete } from '@/components/search-autocomplete';
import { LoadingSkeletons } from '@/components/loading-skeletons';
import { EmptyStates } from '@/components/empty-states';
import { useLanguage } from '@/app/context/LanguageContext';

function SearchPageContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
  const { t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) setRecentSearches(JSON.parse(saved));
  }, []);

  useEffect(() => {
    if (query) {
      const updated = [query, ...recentSearches.filter(q => q !== query)].slice(0, 5);
      setRecentSearches(updated);
      localStorage.setItem('recentSearches', JSON.stringify(updated));
      fetchResults();
    } else {
      setProducts([]);
    }
  }, [query]);

  const fetchResults = async () => {
    setLoading(true);
    try {
      const res = await api.search.products(query);
      setProducts(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="max-w-xl mx-auto mb-8">
        <h1 className="text-2xl font-bold mb-4 text-center">Search Products</h1>
        <SearchAutocomplete />
        
        {!query && recentSearches.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-medium text-muted-foreground mb-2">Recent Searches</h3>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((s, i) => (
                <a key={i} href={`/search?q=${encodeURIComponent(s)}`} className="px-3 py-1 bg-muted rounded-full text-sm hover:bg-muted/80">
                  {s}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      {query && (
        <div className="mt-8">
          <h2 className="text-xl mb-6">
            Results for: <span className="font-bold">&quot;{query}&quot;</span>
          </h2>

          {loading ? (
            <LoadingSkeletons />
          ) : products.length === 0 ? (
            <EmptyStates message="We couldn't find any products matching your search." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {products.map(p => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-[50vh]" />}>
      <SearchPageContent />
    </Suspense>
  );
}
