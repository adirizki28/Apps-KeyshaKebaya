"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PackageOpen } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/storefront/Header";
import { Badge } from "@/components/ui/badge";
import { formatCountdown, getOrderStatusMeta } from "@/lib/order-utils";
import { createClient } from "@/lib/supabase/client";
import { cn, formatRupiah } from "@/lib/utils";
import type { Order, OrderItem, OrderStatus } from "@/types/database";

interface OrderItemWithProduct extends OrderItem {
  products?: { images?: string[] | null; name?: string | null } | null;
}

interface OrderWithItems extends Order {
  order_items: OrderItemWithProduct[];
}

const STATUS_TABS: Array<{ key: string; label: string }> = [
  { key: "", label: "Semua" },
  { key: "pending", label: "Belum Bayar" },
  { key: "processing", label: "Dikemas" },
  { key: "shipped", label: "Dikirim" },
  { key: "delivered", label: "Selesai" },
  { key: "cancelled", label: "Dibatalkan" },
];

function matchesTab(status: OrderStatus, tabKey: string): boolean {
  if (!tabKey) return true;
  if (tabKey === "processing") return status === "paid" || status === "processing";
  if (tabKey === "cancelled") {
    return (
      status === "cancelled" || status === "expired" || status === "refunded"
    );
  }
  return status === tabKey;
}

function getExpiresAtIso(order: Order): string {
  if (order.expires_at) return order.expires_at;
  const created = new Date(order.created_at).getTime();
  return new Date(created + 24 * 60 * 60 * 1000).toISOString();
}

function PesananListContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("status") ?? "";

  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }

      const { data, error } = await supabase
        .from("orders")
        .select(
          `
          *,
          order_items (
            *,
            products ( images, name )
          )
        `
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        toast.error(`Gagal memuat pesanan: ${error.message}`);
        return;
      }

      setOrders(((data as OrderWithItems[]) ?? []).map((o) => ({
        ...o,
        order_items: o.order_items ?? [],
      })));
    } catch {
      toast.error("Terjadi kesalahan saat memuat daftar pesanan.");
    } finally {
      setIsLoading(false);
    }
  }, [pathname, router]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const hasPending = orders.some((o) => o.status === "pending");
    if (!hasPending) return;

    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, [orders]);

  const handleTabChange = (key: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!key) params.delete("status");
    else params.set("status", key);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filteredOrders = orders.filter((order) =>
    matchesTab(order.status, activeTab)
  );

  return (
    <div className="mx-auto min-h-screen max-w-md bg-card text-foreground">
      <Header variant="subpage" title="Pesanan Saya" backHref="/akun" />

      {/* Filter Tabs */}
      <div className="border-b border-divider bg-card px-4 py-3">
        <div
          role="tablist"
          aria-label="Filter status pesanan"
          className="flex w-full items-center gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {STATUS_TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key || "all"}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleTabChange(tab.key)}
                className={cn(
                  "shrink-0 cursor-pointer whitespace-nowrap px-3 py-1.5 text-base font-normal transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "bg-background text-primary hover:bg-secondary"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Daftar Pesanan */}
      <div className="flex flex-col divide-y divide-divider px-4">
        {isLoading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-3 py-4">
              <div className="flex justify-between">
                <div className="h-4 w-40 animate-pulse bg-muted" />
                <div className="h-4 w-20 animate-pulse bg-muted" />
              </div>
              <div className="flex gap-3">
                <div className="size-[82px] animate-pulse bg-muted" />
                <div className="flex flex-1 flex-col justify-between">
                  <div className="h-4 w-2/3 animate-pulse bg-muted" />
                  <div className="h-4 w-1/3 animate-pulse bg-muted" />
                </div>
              </div>
            </div>
          ))
        ) : filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <PackageOpen
              className="h-10 w-10 text-placeholder"
              strokeWidth={1.25}
            />
            <p className="text-h3 font-medium text-foreground">
              Belum ada pesanan
            </p>
            <p className="text-base text-muted-foreground">
              Pesanan Anda dengan status ini akan muncul di sini.
            </p>
            <Link
              href="/"
              className="mt-2 flex h-10 items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground"
            >
              Mulai Belanja
            </Link>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const meta = getOrderStatusMeta(order.status);
            const totalQty = order.order_items.reduce(
              (sum, item) => sum + item.quantity,
              0
            );
            const isPending = order.status === "pending";
            const countdown = isPending
              ? formatCountdown(getExpiresAtIso(order), nowMs)
              : null;

            return (
              <div key={order.id} className="flex flex-col gap-3 py-4">
                <Link
                  href={`/pesanan/${order.id}`}
                  className="flex flex-col gap-3"
                >
                  {/* Header Kartu Pesanan */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2 text-h3 font-normal text-primary">
                      <span className="shrink-0 text-muted-foreground">
                        No. Pesanan
                      </span>
                      <span className="truncate font-medium">
                        {order.order_number}
                      </span>
                    </div>
                    <Badge
                      className={cn(
                        "h-auto shrink-0 rounded-none border-0 px-2 py-1 text-label font-semibold",
                        meta.badgeClass
                      )}
                    >
                      {meta.label}
                    </Badge>
                  </div>

                  {/* Daftar Item */}
                  <div className="flex flex-col divide-y divide-divider">
                    {order.order_items.map((item) => {
                      const thumb = item.products?.images?.[0] ?? null;
                      const variantText = [item.size, item.color]
                        .filter(Boolean)
                        .join(" • ");

                      return (
                        <div
                          key={item.id}
                          className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="relative size-[82px] shrink-0 overflow-hidden bg-muted">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={item.product_name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center px-1 text-center text-label text-placeholder">
                                No Image
                              </div>
                            )}
                          </div>

                          <div className="flex h-[82px] min-w-0 flex-1 flex-col justify-between">
                            <div className="flex flex-col gap-1">
                              <p className="truncate text-h3 font-medium text-primary">
                                {item.product_name}
                              </p>
                              {variantText ? (
                                <p className="truncate text-caption text-muted-foreground">
                                  {variantText}
                                </p>
                              ) : null}
                            </div>

                            <div className="flex items-center justify-between gap-2 text-base text-primary">
                              <span>{formatRupiah(item.unit_price)}</span>
                              <span className="font-medium">
                                x {item.quantity}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Link>

                {/* Ringkasan & Aksi */}
                <div className="flex items-end justify-between gap-3 pt-1">
                  <div className="flex flex-col gap-1 text-base">
                    <p className="text-primary">
                      Total Pesanan ({totalQty} Produk) :{" "}
                      <span className="font-medium">
                        {formatRupiah(order.total_amount)}
                      </span>
                    </p>
                    {isPending && countdown ? (
                      <p className="text-base text-primary">
                        Bayar Dalam{" "}
                        <span className="font-medium text-status-action-text">
                          {countdown}
                        </span>
                      </p>
                    ) : null}
                  </div>

                  {isPending ? (
                    <Link
                      href={`/pesanan/${order.id}/bayar`}
                      className="flex h-10 shrink-0 items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
                    >
                      Bayar
                    </Link>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function PesananPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-screen max-w-md bg-card text-foreground">
          <Header variant="subpage" title="Pesanan Saya" backHref="/akun" />
          <div className="p-4">
            <div className="h-24 w-full animate-pulse bg-muted" />
          </div>
        </div>
      }
    >
      <PesananListContent />
    </Suspense>
  );
}
