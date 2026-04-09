'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '@/app/lib/api';
import { CartItem } from '@/app/types';
import { useAuth } from './AuthContext';

interface CartContextType {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  addItem: (product: any /* eslint-disable-line @typescript-eslint/no-explicit-any */, quantity: number, weightOption?: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) => Promise<void>;
  removeItem: (itemId: string, weight?: string) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number, weight?: string) => Promise<void>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType>({} as CartContextType);

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);

  async function loadCart() {
    try {
      const res = await api.cart.get();
      if (res.data) {
        setItems(res.data.items || []);
      }
    } catch (error) {
      console.error('Failed to load cart', error);
    }
  }

  useEffect(() => {
    if (user) {
      loadCart();
    } else {
      setItems([]);
    }
  }, [user]);

  const addItem = async (product: any /* eslint-disable-line @typescript-eslint/no-explicit-any */, quantity: number, weightOption?: any /* eslint-disable-line @typescript-eslint/no-explicit-any */) => {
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
      setItems([...items, { ...product, quantity, weight: newItem.weight, unitPrice: product.basePrice }]);
    }

    try {
      await api.cart.add(newItem);
      loadCart(); // Refresh from server
    } catch (error) {
      console.error('Failed to add item', error);
      loadCart(); // Revert on failure
    }
  };

  const removeItem = async (itemId: string, weight: string = 'default') => {
    setItems(items.filter(i => !(i.productId === itemId && i.weight === weight)));
    try {
      await api.cart.remove(itemId, weight);
      loadCart();
    } catch (error) {
      console.error('Failed to remove item', error);
    }
  };

  const updateQuantity = async (itemId: string, quantity: number, weight: string = 'default') => {
    if (quantity <= 0) return removeItem(itemId, weight);
    
    setItems(items.map(i => (i.productId === itemId && i.weight === weight) ? { ...i, quantity } : i));
    try {
      await api.cart.update(itemId, quantity, weight);
      loadCart();
    } catch (error) {
      console.error('Failed to update quantity', error);
    }
  };

  const clearCart = async () => {
    setItems([]);
    try {
      await api.cart.clear();
    } catch (error) {
      console.error('Failed to clear cart', error);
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
