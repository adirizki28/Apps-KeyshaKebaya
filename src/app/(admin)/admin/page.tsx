import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth/admin";
import { getOrderStatusMeta } from "@/lib/order-utils";
import { createAdminClient } from "@/lib/supabase/admin";
import { cn, formatRupiah } from "@/lib/utils";
import type { Order, OrderItem, OrderStatus, Product } from "@/types/database";

interface OrderItemWithProduct extends OrderItem {
  products?: { images?: string[] | null; name?: string | null } | null;
}

interface OrderWithItems extends Order {
  order_items: OrderItemWithProduct[];
}

const PAID_STATUSES = new Set<string>([
  "paid",
  "settlement",
  "processing",
  "shipped",
  "delivered",
]);

const PACKING_STATUSES = new Set<string>(["paid", "settlement", "processing"]);

const DAY_LABELS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function formatCompactRupiah(amount: number): string {
  if (amount >= 1_000_000) {
    const val = (amount / 1_000_000).toFixed(amount % 1_000_000 === 0 ? 0 : 1);
    return `Rp ${val}Jt`;
  }
  if (amount >= 1_000) {
    return `Rp ${Math.round(amount / 1_000)}K`;
  }
  return formatRupiah(amount);
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <div className="grid grid-cols-3 gap-2">
        <div className="h-16 animate-pulse bg-muted" />
        <div className="h-16 animate-pulse bg-muted" />
        <div className="h-16 animate-pulse bg-muted" />
      </div>
      <div className="h-56 animate-pulse bg-muted" />
      <div className="h-44 animate-pulse bg-muted" />
      <div className="h-48 animate-pulse bg-muted" />
    </div>
  );
}

async function AdminDashboardContent() {
  await requireAdmin();
  const admin = createAdminClient();

  const [ordersRes, productsRes, soldItemsRes] = await Promise.all([
    admin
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
      .order("created_at", { ascending: false }),
    admin
      .from("products")
      .select("*")
      .order("created_at", { ascending: false }),
    admin.from("order_items").select("product_id, quantity"),
  ]);

  const allOrders: OrderWithItems[] = ((ordersRes.data as OrderWithItems[]) ?? []).map(
    (o) => ({
      ...o,
      order_items: o.order_items ?? [],
    })
  );
  const allProducts: Product[] = (productsRes.data as Product[]) ?? [];

  // 1. KPI Counts
  const needPackingCount = allOrders.filter(
    (o) =>
      PACKING_STATUSES.has(String(o.status).toLowerCase()) && !o.tracking_number
  ).length;
  const lowStockCount = allProducts.filter((p) => (p.stock ?? 0) <= 5).length;
  const pendingPaymentCount = allOrders.filter(
    (o) => String(o.status).toLowerCase() === "pending"
  ).length;

  // 2. Tren Penjualan 7 Hari Terakhir (hanya order lunas)
  const paidOrders = allOrders.filter((o) =>
    PAID_STATUSES.has(String(o.status).toLowerCase())
  );

  const now = new Date();
  const days: Array<{ key: string; label: string; total: number }> = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    days.push({
      key,
      label: DAY_LABELS[d.getDay()],
      total: 0,
    });
  }

  const dayMap = new Map(days.map((d) => [d.key, d]));
  let weekOrdersCount = 0;
  let weekRevenue = 0;

  for (const order of paidOrders) {
    const d = new Date(order.created_at);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const bucket = dayMap.get(key);
    if (bucket) {
      bucket.total += order.total_amount ?? 0;
      weekOrdersCount += 1;
      weekRevenue += order.total_amount ?? 0;
    }
  }

  const maxDayTotal = Math.max(...days.map((d) => d.total), 0);
  const peakIndex =
    maxDayTotal > 0 ? days.findIndex((d) => d.total === maxDayTotal) : -1;

  // 3. Performa Produk (top 3 berdasarkan jumlah terjual)
  const soldByProduct = new Map<string, number>();
  for (const row of (soldItemsRes.data as Array<{
    product_id: string | null;
    quantity: number;
  }>) ?? []) {
    if (!row.product_id) continue;
    soldByProduct.set(
      row.product_id,
      (soldByProduct.get(row.product_id) ?? 0) + (row.quantity ?? 0)
    );
  }

  const topProducts = [...allProducts]
    .sort(
      (a, b) =>
        (soldByProduct.get(b.id) ?? 0) - (soldByProduct.get(a.id) ?? 0)
    )
    .slice(0, 3);

  // 4. Pesanan Terbaru (3 terbaru)
  const latestOrders = allOrders.slice(0, 3);

  return (
    <div className="flex flex-col">
      <AdminPageHeader
        title="Ringkasan"
        action={
          <span className="flex items-center gap-1 border border-border bg-card px-3 py-1.5 text-base font-normal text-primary">
            <span>Hari Ini</span>
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
        }
      />

      <div className="flex flex-col gap-6 px-4 py-4 pb-8">
      {/* 1. KPI Cards */}
      <section className="grid grid-cols-3 gap-2">
        <Link
          href="/admin/pesanan?status=perlu-dikemas"
          className="flex flex-col gap-1 border border-border bg-card p-2.5 transition-colors hover:border-primary"
        >
          <span className="text-base font-medium text-primary">
            {needPackingCount} Pesanan
          </span>
          <div className="flex items-center justify-between gap-1 text-caption text-muted-foreground">
            <span className="truncate">Perlu Dikemas</span>
            <ChevronRight className="h-3 w-3 shrink-0" strokeWidth={1.75} />
          </div>
        </Link>

        <Link
          href="/admin/produk"
          className="flex flex-col gap-1 border border-border bg-card p-2.5 transition-colors hover:border-primary"
        >
          <span className="text-base font-medium text-primary">
            {lowStockCount} Produk
          </span>
          <div className="flex items-center justify-between gap-1 text-caption text-muted-foreground">
            <span className="truncate">Stok Menipis</span>
            <ChevronRight className="h-3 w-3 shrink-0" strokeWidth={1.75} />
          </div>
        </Link>

        <Link
          href="/admin/pesanan?status=menunggu-bayar"
          className="flex flex-col gap-1 border border-border bg-card p-2.5 transition-colors hover:border-primary"
        >
          <span className="text-base font-medium text-primary">
            {pendingPaymentCount} Pesanan
          </span>
          <div className="flex items-center justify-between gap-1 text-caption text-muted-foreground">
            <span className="truncate">Menunggu Bayar</span>
            <ChevronRight className="h-3 w-3 shrink-0" strokeWidth={1.75} />
          </div>
        </Link>
      </section>

      {/* 2. Tren Penjualan */}
      <section className="flex flex-col gap-3 border-b border-divider pb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-h3 font-medium text-primary">Tren Penjualan</h2>
          <span className="border border-border bg-card px-2.5 py-1 text-caption text-primary">
            7 Hari Terakhir
          </span>
        </div>

        {/* Pure CSS Bar Chart */}
        <div className="relative pt-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-6 left-0 top-8 flex flex-col justify-between"
          >
            <div className="border-t border-dashed border-divider" />
            <div className="border-t border-dashed border-divider" />
            <div className="border-t border-dashed border-divider" />
            <div className="border-t border-divider" />
          </div>

          <div className="relative z-10 grid h-36 grid-cols-7 items-end gap-2">
            {days.map((day, index) => {
              const isPeak = index === peakIndex && day.total > 0;
              const heightPct =
                maxDayTotal > 0
                  ? Math.max(day.total > 0 ? 12 : 4, (day.total / maxDayTotal) * 100)
                  : 4;

              return (
                <div
                  key={day.key}
                  className="flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <div className="relative flex w-full flex-1 items-end justify-center">
                    {isPeak ? (
                      <div className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap bg-primary px-1.5 py-0.5 text-label font-semibold text-primary-foreground">
                        {formatCompactRupiah(day.total)}
                      </div>
                    ) : null}
                    <div
                      className={cn(
                        "w-full max-w-[28px] transition-all",
                        isPeak ? "bg-accent" : "bg-secondary"
                      )}
                      style={{ height: `${heightPct}%` }}
                      title={`${day.label}: ${formatRupiah(day.total)}`}
                    />
                  </div>
                  <span className="text-caption text-muted-foreground">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Summary 2 Kolom */}
        <div className="grid grid-cols-2 border border-border bg-card">
          <div className="flex flex-col items-center gap-0.5 py-3 text-center">
            <span className="text-caption text-muted-foreground">
              Jumlah Pesanan
            </span>
            <span className="text-h3 font-semibold text-primary">
              {weekOrdersCount}
            </span>
          </div>
          <div className="flex flex-col items-center gap-0.5 border-l border-border py-3 text-center">
            <span className="text-caption text-muted-foreground">
              Total Omzet
            </span>
            <span className="text-h3 font-semibold text-primary">
              {formatRupiah(weekRevenue)}
            </span>
          </div>
        </div>
      </section>

      {/* 3. Performa Produk */}
      <section className="flex flex-col gap-3 border-b border-divider pb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-h3 font-medium text-primary">Performa Produk</h2>
          <Link
            href="/admin/produk"
            className="text-base font-normal text-primary transition-colors hover:text-muted-foreground"
          >
            Lihat Semua
          </Link>
        </div>

        {topProducts.length === 0 ? (
          <div className="border border-divider bg-background py-6 text-center text-base text-muted-foreground">
            Belum ada produk yang ditambahkan.
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-divider">
            {topProducts.map((product) => {
              const thumb = product.images?.[0] ?? null;
              const soldCount = soldByProduct.get(product.id) ?? 0;

              return (
                <Link
                  key={product.id}
                  href={`/admin/produk`}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="relative size-16 shrink-0 overflow-hidden bg-muted">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <p className="truncate text-h3 font-medium text-primary">
                        {product.name}
                      </p>
                      <p className="text-caption text-muted-foreground">
                        Stok {product.stock} Panel
                      </p>
                      <p className="text-base text-primary">
                        {formatRupiah(product.price)}
                      </p>
                      <div className="flex items-center gap-1.5 pt-0.5">
                        <span className="bg-accent/25 px-1.5 py-0.5 text-label font-semibold text-primary">
                          {soldCount} Terjual
                        </span>
                      </div>
                    </div>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                    strokeWidth={1.75}
                  />
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Pesanan Terbaru */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-h3 font-medium text-primary">Pesanan Terbaru</h2>
          <Link
            href="/admin/pesanan"
            className="text-base font-normal text-primary transition-colors hover:text-muted-foreground"
          >
            Lihat Semua
          </Link>
        </div>

        {latestOrders.length === 0 ? (
          <div className="border border-divider bg-background py-8 text-center text-base text-muted-foreground">
            Belum ada pesanan masuk.
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-divider">
            {latestOrders.map((order) => {
              const meta = getOrderStatusMeta(order.status as OrderStatus);
              const totalQty = order.order_items.reduce(
                (sum, item) => sum + item.quantity,
                0
              );

              return (
                <div
                  key={order.id}
                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0"
                >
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
                        meta.badgeClass
                      )}
                    >
                      {meta.label}
                    </Badge>
                  </div>

                  <div className="flex flex-col divide-y divide-divider">
                    {order.order_items.map((item) => {
                      const thumb = item.products?.images?.[0] ?? null;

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
                            <p className="truncate text-base font-medium text-primary">
                              {item.product_name}
                            </p>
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
      </section>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
