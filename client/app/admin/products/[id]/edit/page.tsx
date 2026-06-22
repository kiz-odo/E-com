'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/app/lib/api';
import { Category, Product } from '@/app/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type ProductForm = {
  name_en: string;
  name_si: string;
  description_en: string;
  description_si: string;
  categoryId: string;
  type: 'organic' | 'normal';
  basePrice: string;
  stock: string;
  isActive: boolean;
  imageUrl: string;
};

const initialForm: ProductForm = {
  name_en: '',
  name_si: '',
  description_en: '',
  description_si: '',
  categoryId: '',
  type: 'normal',
  basePrice: '',
  stock: '',
  isActive: true,
  imageUrl: '',
};

type ImageUploadResponse = {
  success?: boolean;
  message?: string;
  data?: {
    url?: string;
  };
};

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  const [form, setForm] = useState<ProductForm>(initialForm);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!id) {
        setError('Invalid product id');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      const [productRes, categoriesRes] = await Promise.all([
        api.get<Product>(`/products/${id}`),
        api.get<Category[]>('/categories'),
      ]);

      if (!productRes.data) {
        setError(typeof productRes.message === 'string' ? productRes.message : 'Failed to load product');
        setLoading(false);
        return;
      }

      if (Array.isArray(categoriesRes.data)) {
        setCategories(categoriesRes.data);
      }

      const product = productRes.data;
      setForm({
        name_en: product.name_en || '',
        name_si: product.name_si || '',
        description_en: product.description_en || '',
        description_si: product.description_si || '',
        categoryId: product.categoryId || '',
        type: product.type || 'normal',
        basePrice: String(product.basePrice ?? ''),
        stock: String(product.stock ?? ''),
        isActive: product.isActive,
        imageUrl: product.images?.[0] || '',
      });

      setLoading(false);
    };

    void loadData();
  }, [id]);

  const isValidImageUrl = (value: string): boolean => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);

    if (file.type !== 'image/png') {
      setError('Please upload a PNG image file.');
      event.target.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploadingImage(true);

    try {
      const response = await api.fetchWithAuth('/products/upload-image', {
        method: 'POST',
        body: formData,
      }) as ImageUploadResponse;

      const uploadedUrl = response?.data?.url;
      if (response?.success && typeof uploadedUrl === 'string' && uploadedUrl.trim()) {
        setForm(prev => ({ ...prev, imageUrl: uploadedUrl }));
      } else {
        setError(typeof response?.message === 'string' ? response.message : 'Failed to upload image.');
      }
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Failed to upload image.');
    } finally {
      setUploadingImage(false);
      event.target.value = '';
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;

    setError(null);

    const basePrice = Number(form.basePrice);
    const stock = Number(form.stock);

    if (!Number.isFinite(basePrice) || basePrice < 0) {
      setError('Base price must be a valid non-negative number.');
      return;
    }

    if (!Number.isFinite(stock) || stock < 0) {
      setError('Stock must be a valid non-negative number.');
      return;
    }

    const imageUrl = form.imageUrl.trim();
    if (imageUrl && !isValidImageUrl(imageUrl)) {
      setError('Image URL must be a valid http or https link.');
      return;
    }

    setSaving(true);

    const payload = {
      name_en: form.name_en.trim(),
      name_si: form.name_si.trim(),
      description_en: form.description_en.trim(),
      description_si: form.description_si.trim(),
      categoryId: form.categoryId,
      type: form.type,
      basePrice,
      stock,
      isActive: form.isActive,
      images: imageUrl ? [imageUrl] : [],
    };

    const res = await api.put(`/products/${id}`, payload);

    if (res.success) {
      router.push('/admin/products');
      return;
    }

    setError(typeof res.message === 'string' ? res.message : 'Failed to update product');
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Edit Product: {id}</h1>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">Loading product...</div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-card border p-6 rounded-lg space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="name_en">Name (English)</label>
              <Input
                id="name_en"
                value={form.name_en}
                onChange={(event) => setForm(prev => ({ ...prev, name_en: event.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="name_si">Name (Sinhala)</label>
              <Input
                id="name_si"
                value={form.name_si}
                onChange={(event) => setForm(prev => ({ ...prev, name_si: event.target.value }))}
                required
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="description_en">Description (English)</label>
              <textarea
                id="description_en"
                value={form.description_en}
                onChange={(event) => setForm(prev => ({ ...prev, description_en: event.target.value }))}
                className="min-h-24 w-full rounded-md border bg-transparent px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="description_si">Description (Sinhala)</label>
              <textarea
                id="description_si"
                value={form.description_si}
                onChange={(event) => setForm(prev => ({ ...prev, description_si: event.target.value }))}
                className="min-h-24 w-full rounded-md border bg-transparent px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium" htmlFor="category">Category</label>
              <select
                id="category"
                value={form.categoryId}
                onChange={(event) => setForm(prev => ({ ...prev, categoryId: event.target.value }))}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                required
              >
                <option value="">Select category</option>
                {categories.map(category => (
                  <option key={category.id} value={category.id}>{category.name_en}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="type">Type</label>
              <select
                id="type"
                value={form.type}
                onChange={(event) => setForm(prev => ({ ...prev, type: event.target.value as 'organic' | 'normal' }))}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="normal">Normal</option>
                <option value="organic">Organic</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="stock">Stock</label>
              <Input
                id="stock"
                type="number"
                min={0}
                value={form.stock}
                onChange={(event) => setForm(prev => ({ ...prev, stock: event.target.value }))}
                required
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 max-w-sm">
              <label className="text-sm font-medium" htmlFor="basePrice">Base Price (LKR)</label>
              <Input
                id="basePrice"
                type="number"
                min={0}
                step="0.01"
                value={form.basePrice}
                onChange={(event) => setForm(prev => ({ ...prev, basePrice: event.target.value }))}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="active">Status</label>
              <select
                id="active"
                value={form.isActive ? 'active' : 'inactive'}
                onChange={(event) => setForm(prev => ({ ...prev, isActive: event.target.value === 'active' }))}
                className="h-9 w-full max-w-sm rounded-md border bg-background px-3 text-sm"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="space-y-4 rounded-lg border p-4">
            <h2 className="text-sm font-semibold">Product Image</h2>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="imageUrl">Image URL (Link)</label>
              <Input
                id="imageUrl"
                type="url"
                placeholder="https://example.com/product.png"
                value={form.imageUrl}
                onChange={(event) => setForm(prev => ({ ...prev, imageUrl: event.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="imageFile">Or Upload PNG</label>
              <Input
                id="imageFile"
                type="file"
                accept="image/png"
                onChange={(event) => {
                  void handleImageUpload(event);
                }}
                disabled={uploadingImage}
              />
              <p className="text-xs text-muted-foreground">
                {uploadingImage ? 'Uploading image...' : 'PNG files only. Uploaded image URL will replace the current one.'}
              </p>
            </div>

            {form.imageUrl && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Preview</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={form.imageUrl}
                  alt="Product preview"
                  className="h-40 w-40 rounded-md border object-cover"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={saving || uploadingImage}>{saving ? 'Saving...' : 'Save Changes'}</Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
          </div>
        </form>
      )}
    </div>
  );
}
