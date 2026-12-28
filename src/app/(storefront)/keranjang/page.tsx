"use client";

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/storefront/Header";
import { CartItem } from "@/components/storefront/CartItem";
import {
  useCart,
  type CartProductSnapshot,
} from "@/components/storefront/CartProvider";
import { createClient } from "@/lib/supabase/client";
import { cn, formatRupiah } from "@/lib/utils";

export default function KeranjangPage() {
  const { items, subtotal, totalItems, updateQuantity, removeItem, syncItems } =
    useCart();

  const itemIdsKey = useMemo(
    () =>
      items
        .map((item) => item.id)
        .sort()
        .join(","),
    [items]
  );
  const lastSyncedKeyRef = useRef<string>("");

  useEffect(() => {
    if (!itemIdsKey || lastSyncedKeyRef.current === itemIdsKey) return;
    lastSyncedKeyRef.current = itemIdsKey;

    const ids = itemIdsKey.split(",").filter(Boolean);
    if (ids.length === 0) return;

    let active = true;

    async function revalidateCart() {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("products")
          .select("id, name, slug, price, stock, weight_grams, images, is_active")
          .in("id", ids);

        if (!active || error || !data) return;

        const snapshots: CartProductSnapshot[] = data.map((row) => ({
          id: String(row.id),
          name: String(row.name ?? ""),
          slug: String(row.slug ?? ""),
          price: Number(row.price ?? 0),
          stock: Math.max(0, Math.floor(Number(row.stock ?? 0))),
          weight_grams: Number(row.weight_grams ?? 350),
          image:
            Array.isArray(row.images) && row.images.length > 0
              ? String(row.images[0])
              : null,
          is_active: Boolean(row.is_active),
        }));

        syncItems(snapshots);
      } catch {
        // Biarkan data lokal tetap tampil jika jaringan bermasalah
      }
    }

    void revalidateCart();
    return () => {
      active = false;
    };
  }, [itemIdsKey, syncItems]);

  const unavailableItems = useMemo(
    () =>
      items.filter(
        (item) =>
          item.is_active === false ||
          item.stock <= 0 ||
          item.quantity > item.stock
      ),
    [items]
  );
  const hasUnavailable = unavailableItems.length > 0;

  return (
    <div className="mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden bg-card text-foreground">
      <div className="shrink-0">
        <Header variant="subpage" title="Keranjang" backHref="/" />
      </div>

      {items.length === 0 ? (
        <div className="flex flex-1 min-h-0 flex-col items-center justify-center gap-5 px-4 pb-[calc(4rem+env(safe-area-inset-bottom))] text-center">
          <ShoppingBag
            className="h-10 w-10 text-placeholder"
            strokeWidth={1.25}
          />
          <div className="flex flex-col gap-1">
            <p className="text-h3 font-medium text-foreground">
              Keranjang belanja Anda masih kosong.
            </p>
            <p className="text-base text-muted-foreground">
              Jelajahi koleksi kebaya pilihan kami untuk mulai berbelanja.
            </p>
          </div>
          <div className="flex w-full max-w-xs flex-col gap-2">
            <Link
              href="/"
              className="flex h-11 w-full items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4">
            {hasUnavailable ? (
              <div className="mb-4 border border-status-action-text/20 bg-status-action-bg px-3 py-2.5 text-caption text-status-action-text">
                Ada produk yang stoknya habis atau sudah tidak tersedia. Hapus
                item tersebut sebelum lanjut ke checkout.
              </div>
            ) : null}

            <div className="flex flex-col divide-y divide-divider">
              {items.map((item) => {
                const isItemUnavailable =
                  item.is_active === false || item.stock <= 0;
                return (
                  <div key={item.id} className="py-4 first:pt-0 last:pb-0">
                    <CartItem
                      id={item.id}
                      name={item.name}
                      image={item.image}
                      price={item.price}
                      quantity={item.quantity}
                      stock={item.stock}
                      onDecrement={() =>
                        updateQuantity(item.id, item.quantity - 1)
                      }
                      onIncrement={() =>
                        updateQuantity(item.id, item.quantity + 1)
                      }
                      onRemove={() => removeItem(item.id)}
                    />
                    {isItemUnavailable ? (
                      <p className="mt-1.5 text-caption text-status-action-text">
                        {item.is_active === false
                          ? "Produk sudah tidak tersedia."
                          : "Stok produk sedang habis."}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="shrink-0 border-t border-divider bg-card pb-[calc(4rem+env(safe-area-inset-bottom))]">
            <div className="flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between text-base">
                <span className="text-muted-foreground">
                  Subtotal ({totalItems} item)
                </span>
                <span className="text-h3 font-medium text-foreground">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              {hasUnavailable ? (
                <button
                  type="button"
                  onClick={() =>
                    toast.error(
                      "Hapus produk yang habis atau tidak tersedia terlebih dahulu."
                    )
                  }
                  className={cn(
                    "flex h-11 w-full cursor-not-allowed items-center justify-center bg-primary/40 px-5 text-base font-normal text-primary-foreground"
                  )}
                >
                  Lanjut ke Checkout
                </button>
              ) : (
                <Link
                  href="/checkout"
                  className="flex h-11 w-full items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Lanjut ke Checkout
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
