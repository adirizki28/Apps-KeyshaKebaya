"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Filter, PackageOpen, Search } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Badge } from "@/components/ui/badge";
import { getOrderStatusMeta } from "@/lib/order-utils";
import { cn, formatRupiah } from "@/lib/utils";
import type { Order, OrderItem, OrderStatus } from "@/types/database";

export interface AdminOrderItem extends OrderItem {
  products?: { images?: string[] | null; name?: string | null } | null;
}

export interface AdminOrderWithItems extends Order {
  order_items: AdminOrderItem[];
}

const ADMIN_TABS = [
  { key: "", label: "Semua" },
  { key: "menunggu-bayar", label: "Belum Bayar" },
  { key: "perlu-dikemas", label: "Perlu Dikemas" },
  { key: "dikirim", label: "Dikirim" },
  { key: "selesai", label: "Selesai" },
] as const;

function matchesAdminTab(order: AdminOrderWithItems, tabKey: string): boolean {
  const s = String(order.status).toLowerCase();
  if (!tabKey) return true;
  if (tabKey === "menunggu-bayar" || tabKey === "pending") {
    return s === "pending" || s === "unpaid";
  }
  if (tabKey === "perlu-dikemas" || tabKey === "processing") {
    return (
      (s === "paid" || s === "settlement" || s === "processing") &&
      !order.tracking_number
    );
  }
  if (tabKey === "dikirim" || tabKey === "shipped") {
    return s === "shipped" || (Boolean(order.tracking_number) && s !== "delivered" && s !== "cancelled");
  }
  if (tabKey === "selesai" || tabKey === "delivered") {
    return s === "delivered" || s === "completed";
  }
  return true;
}

function getAdminBadgeLabel(order: AdminOrderWithItems): {
  label: string;
  badgeClass: string;
} {
  const s = String(order.status).toLowerCase();
  if (
    (s === "paid" || s === "settlement" || s === "processing") &&
    !order.tracking_number
  ) {
    return {
      label: "Perlu Dikemas",
      badgeClass: "bg-status-warning-bg text-status-warning-text",
    };
  }
  const meta = getOrderStatusMeta(order.status as OrderStatus);
  return { label: meta.label, badgeClass: meta.badgeClass };
}

export function AdminPesananClient({
  orders,
}: {
  orders: AdminOrderWithItems[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("status") ?? "";

  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [showSort, setShowSort] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim().toLowerCase());
    }, 200);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const needPackingCount = useMemo(
    () => orders.filter((o) => matchesAdminTab(o, "perlu-dikemas")).length,
    [orders]
  );

  const handleTabChange = (key: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!key) params.delete("status");
    else params.set("status", key);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filteredOrders = useMemo(() => {
    const list = orders.filter((order) => {
      if (!matchesAdminTab(order, activeTab)) return false;
      if (!debouncedQuery) return true;
      return (
        order.order_number.toLowerCase().includes(debouncedQuery) ||
        order.customer_name.toLowerCase().includes(debouncedQuery) ||
        order.customer_phone.toLowerCase().includes(debouncedQuery)
      );
    });

    return sortOrder === "oldest" ? [...list].reverse() : list;
  }, [orders, activeTab, debouncedQuery, sortOrder]);

  return (
    <div className="flex flex-col pb-8">
      {/* Unified Sticky Header + Search + Tabs */}
      <AdminPageHeader title="Pesanan">
        <div className="flex flex-col gap-3">
          <div className="relative flex items-center gap-2">
            <div className="relative flex flex-1 items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-placeholder"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari Nama atau No. Pesanan..."
                className="h-11 w-full rounded-none border border-border bg-card pr-3 pl-9 text-base text-foreground outline-none transition-colors placeholder:text-placeholder focus:border-primary"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowSort((prev) => !prev)}
              aria-label="Urutkan pesanan"
              className={cn(
                "flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center border transition-colors",
                showSort || sortOrder === "oldest"
                  ? "border-primary bg-background text-primary"
                  : "border-border bg-card text-primary hover:bg-background"
              )}
            >
              <Filter className="h-4 w-4" strokeWidth={1.75} />
            </button>

            {showSort ? (
              <div className="absolute top-12 right-0 z-30 flex w-40 flex-col border border-border bg-card">
                <button
                  type="button"
                  onClick={() => {
                    setSortOrder("newest");
                    setShowSort(false);
                  }}
                  className={cn(
                    "cursor-pointer px-3 py-2 text-left text-base",
                    sortOrder === "newest"
                      ? "bg-background font-medium text-primary"
                      : "text-foreground hover:bg-background"
                  )}
                >
                  Terbaru
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSortOrder("oldest");
                    setShowSort(false);
                  }}
                  className={cn(
                    "cursor-pointer px-3 py-2 text-left text-base",
                    sortOrder === "oldest"
                      ? "bg-background font-medium text-primary"
                      : "text-foreground hover:bg-background"
                  )}
                >
                  Terlama
                </button>
              </div>
            ) : null}
          </div>

          {/* Scrollable Tabs */}
          <div
            role="tablist"
            aria-label="Filter status pesanan admin"
            className="flex w-full items-center gap-2.5 overflow-x-auto pt-2 pr-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {ADMIN_TABS.map((tab) => {
              const isActive =
                activeTab === tab.key ||
                (tab.key === "menunggu-bayar" && activeTab === "pending") ||
                (tab.key === "perlu-dikemas" && activeTab === "processing") ||
                (tab.key === "dikirim" && activeTab === "shipped") ||
                (tab.key === "selesai" && activeTab === "delivered");
              const showBadge =
                tab.key === "perlu-dikemas" && needPackingCount > 0;

              return (
                <button
                  key={tab.key || "all"}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleTabChange(tab.key)}
                  className={cn(
                    "relative shrink-0 cursor-pointer whitespace-nowrap px-3 py-1.5 text-base font-normal transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-background text-primary hover:bg-secondary"
                  )}
                >
                  {tab.label}
                  {showBadge ? (
                    <span className="absolute -top-2 -right-2 flex min-w-[18px] items-center justify-center bg-accent px-1 py-0.5 text-label leading-none font-semibold text-primary-foreground">
                      {needPackingCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </AdminPageHeader>

      {/* Daftar Pesanan */}
      <div className="px-4">
      {filteredOrders.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-16 text-center">
          <PackageOpen
            className="h-10 w-10 text-placeholder"
            strokeWidth={1.25}
          />
          <p className="text-h3 font-medium text-primary">Belum ada pesanan</p>
          <p className="text-base text-muted-foreground">
            {debouncedQuery
              ? "Tidak ditemukan pesanan yang cocok dengan kata kunci pencarian."
              : "Pesanan pada tab status ini akan muncul di sini."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-divider">
          {filteredOrders.map((order) => {
            const badge = getAdminBadgeLabel(order);
            const totalQty = order.order_items.reduce(
              (sum, item) => sum + item.quantity,
              0
            );

            return (
              <div key={order.id} className="flex flex-col gap-3 py-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2 text-base">
                    <span className="shrink-0 text-muted-foreground">
                      No. Pesanan
                    </span>
                    <span className="truncate font-medium text-primary">
                      {order.order_number}
                    </span>
                  </div>
                  <Badge
                    className={cn(
                      "h-auto shrink-0 rounded-none border-0 px-2 py-1 text-label font-semibold",
                      badge.badgeClass
                    )}
                  >
                    {badge.label}
                  </Badge>
                </div>

                <div className="flex flex-col divide-y divide-divider">
                  {order.order_items.map((item) => {
                    const thumb = item.products?.images?.[0] ?? null;
                    const variant = [item.size, item.color]
                      .filter(Boolean)
                      .join(" • ");

                    return (
                      <div
                        key={item.id}
                        className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0"
                      >
                        <div className="relative size-16 shrink-0 overflow-hidden bg-muted">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={item.product_name}
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>

                        <div className="flex h-16 min-w-0 flex-1 flex-col justify-between">
                          <div className="flex flex-col gap-0.5">
                            <p className="truncate text-base font-medium text-primary">
                              {item.product_name}
                            </p>
                            {variant ? (
                              <p className="truncate text-caption text-muted-foreground">
                                {variant}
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

                <div className="flex items-center justify-between gap-2 pt-1">
                  <p className="text-caption text-primary">
                    Total Pesanan ({totalQty} Produk) :{" "}
                    <span className="font-semibold">
                      {formatRupiah(order.total_amount)}
                    </span>
                  </p>
                  <Link
                    href={`/admin/pesanan/${order.id}`}
                    className="flex h-9 shrink-0 items-center justify-center bg-primary px-4 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    Lihat Pesanan
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
}
