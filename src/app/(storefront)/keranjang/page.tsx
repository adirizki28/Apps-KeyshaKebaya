"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Header } from "@/components/storefront/Header";
import { CartItem } from "@/components/storefront/CartItem";
import { useCart } from "@/components/storefront/CartProvider";
import { formatRupiah } from "@/lib/utils";

export default function KeranjangPage() {
  const { items, subtotal, totalItems, updateQuantity, removeItem } = useCart();

  return (
    <div className="mx-auto min-h-screen max-w-md bg-background text-foreground">
      <Header variant="subpage" title="Keranjang" backHref="/" />

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-5 px-4 py-16 text-center">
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
              href="/katalog"
              className="flex h-11 w-full items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
            >
              Lihat Katalog
            </Link>
            <Link
              href="/"
              className="flex h-11 w-full items-center justify-center border border-border bg-card px-5 text-base font-normal text-foreground transition-colors hover:bg-secondary"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-col px-4 py-4 pb-36">
          <div className="flex flex-col divide-y divide-divider">
            {items.map((item) => (
              <div key={item.id} className="py-4 first:pt-0">
                <CartItem
                  id={item.id}
                  name={item.name}
                  image={item.image}
                  price={item.price}
                  quantity={item.quantity}
                  stock={item.stock}
                  onDecrement={() => updateQuantity(item.id, item.quantity - 1)}
                  onIncrement={() => updateQuantity(item.id, item.quantity + 1)}
                  onRemove={() => removeItem(item.id)}
                />
              </div>
            ))}
          </div>

          <div className="fixed right-0 bottom-16 left-0 z-30 border-t border-divider bg-card">
            <div className="mx-auto flex max-w-md flex-col gap-3 p-4">
              <div className="flex items-center justify-between text-base">
                <span className="text-muted-foreground">
                  Subtotal ({totalItems} item)
                </span>
                <span className="text-h3 font-medium text-foreground">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              <Link
                href="/checkout"
                className="flex h-11 w-full items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
              >
                Lanjut ke Checkout
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
