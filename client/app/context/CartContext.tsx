'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import api from '@/app/lib/api';
import { CartItem, Product, WeightOption } from '@/app/types';
import { resolveProductImageUrl } from '@/app/lib/utils';
import { useAuth } from './AuthContext';
import { toast } from 'sonner';

interface CartContextType {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  addItem: (product: Product, quantity: number, weightOption?: Pick<WeightOption, 'weight'>) => Promise<void>;
  removeItem: (itemId: string, weight?: string) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number, weight?: string) => Promise<void>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType>({} as CartContextType);

function isAuthError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return (
    message.includes('unauthorized') ||
    message.includes('authentication required') ||
    message.includes('invalid or expired authentication token')
  );
}

function isKnownProductAvailabilityError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return (
    message.includes('product not found') ||
    message.includes('product is no longer available') ||
    message.includes('insufficient stock')
  );
}

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const ensureAuthenticated = useCallback(() => {
    if (loading) {
      toast.info('Checking your session. Please try again in a moment.');
      return false;
    }

    if (!user) {
      toast.error('Please log in to manage your cart.');
      return false;
    }

    return true;
  }, [loading, user]);

  const loadCart = useCallback(async () => {
    try {
      const res = await api.cart.get();
      if (res.data && typeof res.data === 'object') {
        const payload = res.data as { items?: CartItem[] };
        setItems(Array.isArray(payload.items) ? payload.items : []);
      }
    } catch (error) {
      if (isAuthError(error)) {
        setItems([]);
        return;
      }
      console.error('Failed to load cart', error);
    }
  }, []);

  // Debounced version to prevent double-fetches after optimistic updates
  const debouncedLoadCart = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { loadCart(); }, 300);
  }, [loadCart]);

  useEffect(() => {
    if (user) {
      loadCart();
    } else {
      setItems([]);
    }
  }, [user, loadCart]);

  const addItem = async (product: Product, quantity: number, weightOption?: Pick<WeightOption, 'weight'>) => {
    if (!ensureAuthenticated()) return;

    const newItem = {
      productId: product.id,
      quantity,
      weight: weightOption?.weight || '1kg'
    };
    
    // Optimistic update
    const existingIndex = items.findIndex(i => i.productId === product.id && i.weight === newItem.weight);
    if (existingIndex > -1) {
      const updated = [...items];
      updated[existingIndex].quantity += quantity;
      setItems(updated);
    } else {
      const optimisticItem: CartItem = {
        productId: product.id,
        productName_en: product.name_en,
        productName_si: product.name_si,
        quantity,
        weight: newItem.weight,
        unitPrice: product.basePrice,
        totalPrice: product.basePrice * quantity,
        image: resolveProductImageUrl(product.images?.[0]),
      };
      setItems([...items, optimisticItem]);
    }

    try {
      await api.cart.add(newItem);
      debouncedLoadCart(); // Debounced refresh from server
    } catch (error) {
      loadCart(); // Immediately revert to server state
      if (isAuthError(error)) {
        toast.error('Please log in to add items to your cart.');
        return;
      }

      if (isKnownProductAvailabilityError(error)) {
        toast.error(error instanceof Error ? error.message : 'This product is currently unavailable.');
        return;
      }

      console.error('Failed to add item', error);
      toast.error('Failed to add item to cart. Please try again.');
    }
  };

  const removeItem = async (itemId: string, weight: string = '1kg') => {
    if (!ensureAuthenticated()) return;

    const previousItems = [...items];
    setItems(items.filter(i => !(i.productId === itemId && i.weight === weight)));
    try {
      await api.cart.remove(itemId, weight);
      debouncedLoadCart();
    } catch (error) {
      setItems(previousItems); // Immediately revert
      if (isAuthError(error)) {
        toast.error('Please log in to manage your cart.');
        return;
      }
      console.error('Failed to remove item', error);
      toast.error('Failed to remove item from cart.');
    }
  };

  const updateQuantity = async (itemId: string, quantity: number, weight: string = '1kg') => {
    if (!ensureAuthenticated()) return;

    if (quantity <= 0) return removeItem(itemId, weight);
    
    const previousItems = [...items];
    setItems(items.map(i => (i.productId === itemId && i.weight === weight) ? { ...i, quantity } : i));
    try {
      await api.cart.update(itemId, quantity, weight);
      debouncedLoadCart();
    } catch (error) {
      setItems(previousItems); // Immediately revert
      if (isAuthError(error)) {
        toast.error('Please log in to manage your cart.');
        return;
      }
      console.error('Failed to update quantity', error);
      toast.error('Failed to update quantity.');
    }
  };

  const clearCart = async () => {
    if (!ensureAuthenticated()) return;

    const previousItems = [...items];
    setItems([]);
    try {
      await api.cart.clear();
    } catch (error) {
      setItems(previousItems); // Restore on failure
      if (isAuthError(error)) {
        toast.error('Please log in to manage your cart.');
        return;
      }
      console.error('Failed to clear cart', error);
      toast.error('Failed to clear cart.');
    }
  };

  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = items.reduce((acc, item) => acc + (item.unitPrice * item.quantity), 0);

  return (
    <CartContext.Provider value={{ items, itemCount, subtotal, addItem, removeItem, updateQuantity, clearCart }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);

