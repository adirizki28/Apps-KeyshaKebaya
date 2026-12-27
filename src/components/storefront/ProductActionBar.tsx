"use client";

import Link from "next/link";
import { CheckCircle2, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { cn, formatRupiah } from "@/lib/utils";
import type { Product } from "@/types/database";

export interface ProductActionBarProps {
  product: Product;
}

export function ProductActionBar({ product }: ProductActionBarProps) {
  const { items, addItem } = useCart();
  const isOutOfStock = product.stock <= 0;
  const isInCart = items.some((item) => item.id === product.id);

  const handleAddToCart = () => {
    if (isOutOfStock) return;

    addItem({
      id: product.id,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0] ?? null,
      price: product.price,
      stock: product.stock,
      weight_grams: product.weight_grams,
    });
  };

  return (
    <div className="fixed right-0 bottom-0 left-0 z-50 border-t border-divider bg-card">
      <div className="mx-auto max-w-md p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {isInCart ? (
          <div className="flex h-11 w-full items-center justify-between bg-primary p-2 text-primary-foreground">
            <div className="flex items-center gap-1">
              <div className="flex size-10 shrink-0 items-center justify-center">
                <CheckCircle2 className="h-6 w-6" strokeWidth={1.5} />
              </div>
              <span className="text-base font-normal whitespace-nowrap">
                Kain Berhasil ditambahkan
              </span>
            </div>

            <Link
              href="/keranjang"
              className="flex h-full items-center justify-center px-5 text-base font-normal whitespace-nowrap text-primary-foreground transition-opacity hover:opacity-85"
            >
              Lihat Keranjang
            </Link>
          </div>
        ) : (
          <div
            className={cn(
              "flex h-11 w-full items-center justify-between bg-primary p-2 text-primary-foreground",
              isOutOfStock && "opacity-60"
            )}
          >
            <div className="flex items-center gap-1 pl-2">
              <ShoppingBag className="h-5 w-5 shrink-0" strokeWidth={1.5} />
              <span className="pl-2 text-base font-normal whitespace-nowrap">
                {formatRupiah(product.price)}
              </span>
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
              className="flex h-full cursor-pointer items-center justify-center px-4 text-base font-normal whitespace-nowrap text-primary-foreground transition-opacity hover:opacity-85 disabled:cursor-not-allowed"
            >
              {isOutOfStock ? "Stok Habis" : "+ Keranjang"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
