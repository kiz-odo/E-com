'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import api from '@/app/lib/api';
import { Product, Category } from '@/app/types';
import { ProductCard } from '@/components/product-card';
import { SearchAutocomplete } from '@/components/search-autocomplete';
import { LoadingSkeletons } from '@/components/loading-skeletons';
import { EmptyStates } from '@/components/empty-states';
import { useLanguage } from '@/app/context/LanguageContext';

const SORT_OPTIONS = [
  { value: 'name_asc', label: 'Name (A–Z)' },
  { value: 'name_desc', label: 'Name (Z–A)' },
  { value: 'price_asc', label: 'Price (Low → High)' },
  { value: 'price_desc', label: 'Price (High → Low)' },
];

function SearchPageContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
  const { t, lang } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // ─── Filters ───
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('name_asc');

  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) setRecentSearches(JSON.parse(saved));
    api.categories.getAll().then((res) => {
      const data = (res as { data?: Category[] })?.data;
      if (Array.isArray(data)) setCategories(data);
    });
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, category, minPrice, maxPrice, sort]);

  const fetchResults = async () => {
    setLoading(true);
    try {
      const filters: Record<string, string> = { sort };
      if (category) filters.category = category;
      if (minPrice) filters.minPrice = minPrice;
      if (maxPrice) filters.maxPrice = maxPrice;
      const res = await api.search.products(query, filters);
      setProducts(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setCategory('');
    setMinPrice('');
    setMaxPrice('');
    setSort('name_asc');
  };

  const hasFilters = category || minPrice || maxPrice || sort !== 'name_asc';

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

          {/* Filter bar */}
          <div className="flex flex-wrap items-end gap-3 mb-6 p-4 bg-muted/40 rounded-lg">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">{t('Category', 'වර්ගය')}</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 rounded-md border bg-background px-3 text-sm min-w-[140px]"
              >
                <option value="">{t('All categories', 'සියලු වර්ග')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'si' ? c.name_si : c.name_en}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">{t('Min Price', 'අවම මිල')}</label>
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="0"
                className="h-9 w-24 rounded-md border bg-background px-3 text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">{t('Max Price', 'උපරිම මිල')}</label>
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="—"
                className="h-9 w-24 rounded-md border bg-background px-3 text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted-foreground">{t('Sort by', 'අනුපිළිවෙල')}</label>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="h-9 rounded-md border bg-background px-3 text-sm min-w-[160px]"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            {hasFilters && (
              <button
                onClick={clearFilters}
                className="h-9 px-3 text-sm text-muted-foreground hover:text-foreground underline"
              >
                {t('Clear filters', 'පෙරහන් ඉවත් කරන්න')}
              </button>
            )}
          </div>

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
