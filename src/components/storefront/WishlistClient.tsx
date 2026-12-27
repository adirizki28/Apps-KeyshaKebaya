"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ProductCard } from "@/components/storefront/ProductCard";
import { ProductCardSkeleton } from "@/components/storefront/ProductCardSkeleton";
import { createClient } from "@/lib/supabase/client";
import type { Product } from "@/types/database";

interface WishlistRow {
  id: string;
  product_id: string;
  created_at: string;
  products: Product | null;
}

export function WishlistClient() {
  const [items, setItems] = useState<WishlistRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadWishlists() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        setIsAuthenticated(false);
        setIsLoading(false);
        return;
      }

      setIsAuthenticated(true);

      const { data, error } = await supabase
        .from("wishlists")
        .select(
          `
          id,
          product_id,
          created_at,
          products ( * )
        `
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!active) return;

      if (error) {
        setLoadError(
          error.message.toLowerCase().includes("wishlists")
            ? "Tabel wishlist belum tersedia di Supabase."
            : "Gagal memuat daftar wishlist."
        );
      } else {
        const rows = ((data as unknown as WishlistRow[] | null) ?? []).filter(
          (row) => Boolean(row.products)
        );
        setItems(rows);
      }

      setIsLoading(false);
    }

    void loadWishlists();
    return () => {
      active = false;
    };
  }, []);

  const handleRemove = async (wishlistId: string, productId: string) => {
    if (removingId) return;
    setRemovingId(wishlistId);

    const previous = items;
    setItems((prev) => prev.filter((item) => item.id !== wishlistId));

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setItems(previous);
        return;
      }

      const { error } = await supabase
        .from("wishlists")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", productId);

      if (error) {
        throw error;
      }

      toast.success("Produk dihapus dari wishlist.");
    } catch {
      setItems(previous);
      toast.error("Gagal menghapus produk dari wishlist.");
    } finally {
      setRemovingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-md px-4 pt-4">
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
        <div className="flex size-14 items-center justify-center border border-border bg-card text-accent">
          <Heart className="h-6 w-6" strokeWidth={1.5} />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-h3 font-medium text-primary">
            Masuk untuk Melihat Wishlist
          </p>
          <p className="text-base text-muted-foreground">
            Simpan kain kebaya favorit Anda agar mudah ditemukan kembali kapan
            saja.
          </p>
        </div>
        <Link
          href="/login?next=/wishlist"
          className="flex h-11 items-center justify-center bg-primary px-6 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
        >
          Masuk Sekarang
        </Link>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="border border-destructive bg-status-action-bg px-4 py-3 text-center text-base text-status-action-text">
          {loadError}
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
        <div className="flex size-14 items-center justify-center border border-border bg-card text-accent">
          <Heart className="h-6 w-6" strokeWidth={1.5} />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-h3 font-medium text-primary">
            Wishlist Anda masih kosong
          </p>
          <p className="text-base text-muted-foreground">
            Ketuk ikon hati pada produk favorit untuk menyimpannya di sini.
          </p>
        </div>
        <Link
          href="/"
          className="flex h-11 items-center justify-center bg-primary px-6 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
        >
          Jelajahi Katalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-4">
      <div className="grid grid-cols-2 gap-3">
        {items.map((item) => {
          const product = item.products;
          if (!product) return null;
          const isRemoving = removingId === item.id;

          return (
            <div key={item.id} className="relative">
              <ProductCard product={product} />
              <button
                type="button"
                disabled={isRemoving}
                aria-label={`Hapus ${product.name} dari wishlist`}
                onClick={() => void handleRemove(item.id, product.id)}
                className="absolute top-2 right-2 z-10 flex size-8 cursor-pointer items-center justify-center border border-border bg-card/95 text-primary transition-colors hover:border-primary disabled:opacity-60"
              >
                {isRemoving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Heart
                    className="h-4 w-4 fill-primary text-primary"
                    strokeWidth={1.75}
                  />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
