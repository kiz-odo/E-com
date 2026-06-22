'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/app/lib/api';
import { Product, WeightOption } from '@/app/types';
import { useCart } from '@/app/context/CartContext';
import { useLanguage } from '@/app/context/LanguageContext';
import { StructuredData } from '@/components/structured-data';
import { Button } from '@/components/ui/button';
import { formatPrice, getProductEmoji, resolveProductImageUrl } from '@/app/lib/utils';
import { animateAddToCart } from '@/lib/cart-fly-animation';
import Image from 'next/image';
import { toast } from 'sonner';

export default function ProductDetailPage() {
  const params = useParams<{ id?: string | string[] }>();
  const productId = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const { t, lang } = useLanguage();
  const { addItem } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedWeight, setSelectedWeight] = useState<WeightOption | null>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!productId) {
      setLoading(false);
      return;
    }

    fetchProduct(productId);
  }, [productId]);

  const fetchProduct = async (id: string) => {
    try {
      const res = await api.get<Product>(`/products/${encodeURIComponent(id)}`);
      if (res.success && res.data) {
        setProduct(res.data);
        if (res.data.weightOptions?.length > 0) {
          setSelectedWeight(res.data.weightOptions[0]);
        }
        return;
      }

      setProduct(null);
      setSelectedWeight(null);
    } catch (err) {
      console.warn('Failed to load product', err);
      setProduct(null);
      setSelectedWeight(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (product) {
      animateAddToCart({
        sourceElement: e.currentTarget,
        itemGlyph: getProductEmoji(product.id),
      });
      addItem(product, quantity, selectedWeight ?? undefined);
    }
  };

  const handleAddToWishlist = async () => {
    if (!product?.id) return;

    try {
      const res = await api.post('/wishlist', { productId: product.id });
      if (res.success === false) {
        toast.error(res.message || 'Failed to add to wishlist');
        return;
      }
      toast.success('Added to wishlist');
    } catch (err) {
      console.warn('Failed to add to wishlist', err);
    }
  };

  if (loading) return <div>{t('common.loading')}</div>;
  if (!product) return <div>{t('common.error')}</div>;

  const name = lang === 'si' ? product.name_si : product.name_en;
  const description = lang === 'si' ? product.description_si : product.description_en;
  const price = selectedWeight?.price || product.basePrice;

  return (
    <div className="max-w-5xl mx-auto">
      <StructuredData type="Product" />
      <div className="grid md:grid-cols-2 gap-8">
        <div className="relative aspect-square bg-muted rounded-xl overflow-hidden">
          <Image
            src={resolveProductImageUrl(product.images?.[0])}
            alt={name}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
        
        <div className="space-y-6">
          <div>
            {product.badges?.map(b => (
              <span key={b} className="inline-block bg-primary text-primary-foreground px-2 py-1 text-xs rounded-full mr-2 uppercase tracking-wide">
                {b}
              </span>
            ))}
            <h1 className="text-3xl font-bold mt-2">{name}</h1>
            <p className="text-2xl font-semibold text-primary mt-4">{formatPrice(price)}</p>
          </div>
          
          <p className="text-muted-foreground">{description}</p>
          
          <div className="space-y-2">
            <h3 className="font-medium">Select Weight:</h3>
            <div className="flex gap-2">
              {product.weightOptions?.map((wo, i) => (
                <button 
                  key={i} 
                  onClick={() => setSelectedWeight(wo)}
                  className={`px-4 py-2 border rounded-md ${selectedWeight?.weight === wo.weight ? 'border-primary bg-primary/10' : ''}`}
                >
                  {wo.weight}
                </button>
              ))}
            </div>
          </div>
          
          <div className="space-y-2">
            <h3 className="font-medium">Quantity:</h3>
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-10 h-10 rounded-full border flex items-center justify-center text-xl"
              >
                -
              </button>
              <span className="text-xl w-8 text-center">{quantity}</span>
              <button 
                onClick={() => setQuantity(quantity + 1)}
                className="w-10 h-10 rounded-full border flex items-center justify-center text-xl"
              >
                +
              </button>
            </div>
          </div>
          
          <div className="flex gap-4 pt-4">
            <Button className="flex-1 bg-fresh hover:bg-fresh/90" size="lg" onClick={handleAddToCart} disabled={product.stock <= 0}>
              {product.stock <= 0 ? t('product.out_of_stock') : t('product.add_to_cart')}
            </Button>
            <Button variant="outline" size="lg" onClick={handleAddToWishlist}>
              ♡
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
