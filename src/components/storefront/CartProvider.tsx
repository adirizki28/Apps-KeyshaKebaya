"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface CartItemData {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  price: number;
  quantity: number;
  stock: number;
  weight_grams: number;
}

interface CartContextValue {
  items: CartItemData[];
  totalItems: number;
  subtotal: number;
  addItem: (item: Omit<CartItemData, "quantity">, qty?: number) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
}

const STORAGE_KEY = "keysha-kebaya-cart";

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItemData[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItemData[];
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia atau rusak
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Abaikan error kuota localStorage
    }
  }, [items, isHydrated]);

  const addItem = useCallback(
    (incoming: Omit<CartItemData, "quantity">, qty = 1) => {
      setItems((prev) => {
        const existingIndex = prev.findIndex((i) => i.id === incoming.id);
        if (existingIndex === -1) {
          const initialQty = Math.min(Math.max(qty, 1), Math.max(incoming.stock, 1));
          return [...prev, { ...incoming, quantity: initialQty }];
        }

        const next = [...prev];
        const current = next[existingIndex];
        const maxQty = Math.max(incoming.stock, current.stock);
        next[existingIndex] = {
          ...current,
          ...incoming,
          quantity: Math.min(current.quantity + qty, maxQty),
        };
        return next;
      });
    },
    []
  );

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const clamped = Math.min(Math.max(quantity, 1), Math.max(item.stock, 1));
        return { ...item, quantity: clamped };
      })
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems,
      subtotal,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
    }),
    [items, totalItems, subtotal, addItem, removeItem, updateQuantity, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart harus digunakan di dalam CartProvider");
  }
  return ctx;
}
