'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/app/lib/api';
import { Product } from '@/app/types';
import { Button } from '@/components/ui/button';

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      setError(null);

      const res = await api.products.getAll({ limit: 50 }) as { data?: Product[]; message?: string };
      if (Array.isArray(res.data)) {
        setProducts(res.data);
      } else {
        setError(typeof res.message === 'string' ? res.message : 'Failed to load products');
      }

      setLoading(false);
    };

    void loadProducts();
  }, []);

  const handleDelete = async (productId: string, productName: string) => {
    if (!window.confirm(`Delete "${productName}"?`)) return;

    setDeletingId(productId);
    setError(null);

    const res = await api.delete(`/products/${productId}`);
    if (res.success) {
      setProducts(prev => prev.filter(product => product.id !== productId));
    } else {
      setError(typeof res.message === 'string' ? res.message : 'Failed to delete product');
    }

    setDeletingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Products</h1>
        <div className="flex items-center gap-2">
          <Link href="/admin/products/import">
            <Button variant="outline">Bulk Import</Button>
          </Link>
          <Link href="/admin/products/new">
            <Button>Add Product</Button>
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="bg-card border rounded-lg overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-muted">
            <tr>
              <th className="p-4 font-medium">Name</th>
              <th className="p-4 font-medium">Price</th>
              <th className="p-4 font-medium">Stock</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5} className="p-4 text-center text-muted-foreground">Loading products...</td>
              </tr>
            )}
            {products.map(p => (
              <tr key={p.id} className="border-t hover:bg-muted/50">
                <td className="p-4">{p.name_en}</td>
                <td className="p-4">Rs. {p.basePrice}</td>
                <td className="p-4">{p.stock}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 text-xs rounded-full ${p.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                    {p.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-4">
                  <Link href={`/admin/products/${p.id}/edit`} className="text-primary hover:underline text-sm mr-4">Edit</Link>
                  <button
                    className="text-destructive hover:underline text-sm disabled:opacity-50"
                    disabled={deletingId === p.id}
                    onClick={() => {
                      void handleDelete(p.id, p.name_en);
                    }}
                  >
                    {deletingId === p.id ? 'Deleting...' : 'Delete'}
                  </button>
                </td>
              </tr>
            ))}
            {!loading && products.length === 0 && (
              <tr>
                <td colSpan={5} className="p-4 text-center text-muted-foreground">No products found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
