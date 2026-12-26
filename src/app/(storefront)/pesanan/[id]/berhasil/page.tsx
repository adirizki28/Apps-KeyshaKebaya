"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Header } from "@/components/storefront/Header";
import { PAYMENT_METHOD_LABELS } from "@/components/storefront/CheckoutPayment";
import { ProductCard } from "@/components/storefront/ProductCard";
import { ProductCardSkeleton } from "@/components/storefront/ProductCardSkeleton";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/utils";
import type { Order, Product } from "@/types/database";

function PembayaranBerhasilContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [order, setOrder] = useState<Order | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingOrder, setLoadingOrder] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadOrder() {
      try {
        const res = await fetch(`/api/orders/${id}`, { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as { order?: Order };
        if (active && json.order) {
          setOrder(json.order);
        }
      } catch {
        // biarkan tampil state ringkas
      } finally {
        if (active) setLoadingOrder(false);
      }
    }

    async function loadRecommendations() {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from("products")
          .select("*")
          .eq("is_active", true)
          .order("is_popular", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(4);

        if (active && data) {
          setProducts(data as Product[]);
        }
      } catch {
        // abaikan jika rekomendasi gagal dimuat
      } finally {
        if (active) setLoadingProducts(false);
      }
    }

    void loadOrder();
    void loadRecommendations();

    return () => {
      active = false;
    };
  }, [id]);

  const paymentMethodLabel = order?.payment_method
    ? (PAYMENT_METHOD_LABELS[order.payment_method] ?? order.payment_method)
    : "-";

  return (
    <div className="mx-auto min-h-screen max-w-md bg-background pb-10 text-foreground">
      <Header variant="subpage" title="Pembayaran Berhasil" backHref="/pesanan" />

      <div className="flex flex-col gap-6 px-4 py-6">
        {/* 1. Block Pembayaran Berhasil */}
        <section className="flex flex-col items-center gap-4 border border-divider bg-card px-5 py-7 text-center">
          <div className="flex size-16 items-center justify-center bg-status-success-bg text-status-success-text">
            <CheckCircle2 className="h-9 w-9" strokeWidth={1.75} />
          </div>

          <div className="flex flex-col gap-1">
            <h2 className="font-serif text-display font-normal text-foreground">
              Pembayaran Berhasil
            </h2>
            <p className="text-base text-muted-foreground">
              Pesananmu sedang kami siapkan.
            </p>
          </div>

          {loadingOrder ? (
            <div className="h-20 w-full animate-pulse bg-muted" />
          ) : order ? (
            <div className="flex w-full flex-col gap-2 border-t border-divider pt-4 text-base">
              <div className="flex items-start justify-between gap-3">
                <span className="shrink-0 text-muted-foreground">
                  No. Pesanan
                </span>
                <span className="text-right font-medium break-all text-primary">
                  {order.order_number}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="shrink-0 text-muted-foreground">
                  Metode Pembayaran
                </span>
                <span className="text-right font-medium text-primary">
                  {paymentMethodLabel}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-divider pt-2">
                <span className="shrink-0 text-muted-foreground">
                  Total Pembayaran
                </span>
                <span className="text-right font-semibold text-primary">
                  {formatRupiah(order.total_amount)}
                </span>
              </div>
            </div>
          ) : null}
        </section>

        {/* 2. Dua Tombol Aksi */}
        <div className="flex flex-col gap-2.5">
          <Link
            href={`/pesanan/${id}`}
            className="flex h-11 w-full items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
          >
            Lihat Detail Pesanan
          </Link>
          <Link
            href="/"
            className="flex h-11 w-full items-center justify-center border border-border bg-card px-5 text-base font-normal text-primary transition-colors hover:bg-secondary"
          >
            Kembali ke Beranda
          </Link>
        </div>

        {/* 3. Rekomendasi Belanja Lagi */}
        <section className="flex flex-col gap-3 pt-2">
          <h3 className="text-h3 font-medium text-primary">
            Rekomendasi Belanja Lagi
          </h3>

          {loadingProducts ? (
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <p className="py-4 text-center text-base text-muted-foreground">
              Belum ada rekomendasi produk lainnya saat ini.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

function BerhasilFallback() {
  return (
    <div className="mx-auto min-h-screen max-w-md bg-background text-foreground">
      <Header variant="subpage" title="Pembayaran Berhasil" backHref="/pesanan" />
      <div className="flex flex-col gap-4 p-4">
        <div className="h-56 w-full animate-pulse bg-muted" />
        <div className="h-11 w-full animate-pulse bg-muted" />
        <div className="h-11 w-full animate-pulse bg-muted" />
      </div>
    </div>
  );
}

export default function PembayaranBerhasilPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<BerhasilFallback />}>
      <PembayaranBerhasilContent params={params} />
    </Suspense>
  );
}
