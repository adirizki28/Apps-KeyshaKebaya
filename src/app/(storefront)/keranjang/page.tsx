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
    <div className="mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden bg-background text-foreground">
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
            <div className="flex flex-col divide-y divide-divider">
              {items.map((item) => (
                <div key={item.id} className="py-4 first:pt-0 last:pb-0">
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
              <Link
                href="/checkout"
                className="flex h-11 w-full items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
              >
                Lanjut ke Checkout
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
