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
  is_active?: boolean;
}

export interface CartProductSnapshot {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  price: number;
  stock: number;
  weight_grams: number;
  is_active: boolean;
}

interface CartContextValue {
  items: CartItemData[];
  totalItems: number;
  subtotal: number;
  addItem: (item: Omit<CartItemData, "quantity">, qty?: number) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  syncItems: (snapshots: CartProductSnapshot[]) => void;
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
        const latestStock = Math.max(0, Math.floor(Number(incoming.stock) || 0));
        const existingIndex = prev.findIndex((i) => i.id === incoming.id);
        if (existingIndex === -1) {
          if (latestStock <= 0) return prev;
          const initialQty = Math.min(Math.max(qty, 1), latestStock);
          return [
            ...prev,
            { ...incoming, stock: latestStock, is_active: true, quantity: initialQty },
          ];
        }

        const next = [...prev];
        const current = next[existingIndex];
        if (latestStock <= 0) {
          next[existingIndex] = {
            ...current,
            ...incoming,
            stock: 0,
            is_active: incoming.is_active ?? current.is_active ?? true,
          };
          return next;
        }

        const maxQty = latestStock;
        next[existingIndex] = {
          ...current,
          ...incoming,
          stock: latestStock,
          is_active: incoming.is_active ?? true,
          quantity: Math.min(Math.max(current.quantity + qty, 1), maxQty),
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
        const latestStock = Math.max(0, Math.floor(Number(item.stock) || 0));
        if (latestStock <= 0) return item;
        const clamped = Math.min(Math.max(quantity, 1), latestStock);
        return { ...item, quantity: clamped };
      })
    );
  }, []);

  const syncItems = useCallback((snapshots: CartProductSnapshot[]) => {
    const byId = new Map(snapshots.map((row) => [row.id, row]));
    setItems((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        const fresh = byId.get(item.id);
        if (!fresh) {
          if (item.is_active !== false || item.stock !== 0) {
            changed = true;
            return { ...item, stock: 0, is_active: false };
          }
          return item;
        }

        const latestStock = Math.max(0, Math.floor(Number(fresh.stock) || 0));
        const nextQty =
          latestStock > 0 ? Math.min(Math.max(item.quantity, 1), latestStock) : item.quantity;

        if (
          item.price !== fresh.price ||
          item.stock !== latestStock ||
          item.quantity !== nextQty ||
          item.is_active !== fresh.is_active ||
          item.name !== fresh.name ||
          item.slug !== fresh.slug ||
          item.image !== fresh.image ||
          item.weight_grams !== fresh.weight_grams
        ) {
          changed = true;
          return {
            ...item,
            name: fresh.name,
            slug: fresh.slug,
            image: fresh.image,
            price: fresh.price,
            stock: latestStock,
            weight_grams: fresh.weight_grams,
            is_active: fresh.is_active,
            quantity: nextQty,
          };
        }
        return item;
      });
      return changed ? next : prev;
    });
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
      syncItems,
      clearCart,
    }),
    [
      items,
      totalItems,
      subtotal,
      addItem,
      removeItem,
      updateQuantity,
      syncItems,
      clearCart,
    ]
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
