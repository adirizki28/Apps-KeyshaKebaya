"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Calendar,
  ChevronRight,
  FileDown,
  Package,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ReportRevenueChart } from "@/components/admin/ReportRevenueChart";
import {
  buildDailyTrend,
  computeReportMetrics,
  computeTopProducts,
  filterOrdersByPeriod,
  formatReportDateTime,
  getPeriodBounds,
  getWibDateKey,
  type ReportOrder,
  type ReportPeriodKey,
} from "@/lib/admin-report";
import { getOrderStatusMeta } from "@/lib/order-utils";
import { cn, formatRupiah } from "@/lib/utils";

const PERIOD_TABS: Array<{ key: ReportPeriodKey; label: string }> = [
  { key: "today", label: "Hari Ini" },
  { key: "7d", label: "7 Hari Terakhir" },
  { key: "30d", label: "30 Hari Terakhir" },
  { key: "this_month", label: "Bulan Ini" },
  { key: "custom", label: "Custom" },
];

export function AdminReportsClient({
  orders,
  referenceNowMs,
}: {
  orders: ReportOrder[];
  referenceNowMs: number;
}) {
  const defaultTodayKey = getWibDateKey(new Date(referenceNowMs));
  const defaultSevenDaysAgoKey = getWibDateKey(
    new Date(referenceNowMs - 6 * 24 * 60 * 60 * 1000)
  );

  const [period, setPeriod] = useState<ReportPeriodKey>("30d");
  const [customStart, setCustomStart] = useState(defaultSevenDaysAgoKey);
  const [customEnd, setCustomEnd] = useState(defaultTodayKey);

  const { startKey, endKey } = useMemo(
    () => getPeriodBounds(period, referenceNowMs, customStart, customEnd),
    [period, referenceNowMs, customStart, customEnd]
  );

  const filteredOrders = useMemo(
    () => filterOrdersByPeriod(orders, startKey, endKey),
    [orders, startKey, endKey]
  );

  const metrics = useMemo(
    () => computeReportMetrics(filteredOrders),
    [filteredOrders]
  );

  const dailyTrend = useMemo(
    () => buildDailyTrend(filteredOrders, startKey, endKey),
    [filteredOrders, startKey, endKey]
  );

  const topProducts = useMemo(
    () => computeTopProducts(filteredOrders, 5),
    [filteredOrders]
  );

  const activePeriodLabel =
    PERIOD_TABS.find((tab) => tab.key === period)?.label ?? "Custom";

  const handleDownloadPdf = () => {
    if (filteredOrders.length === 0) {
      toast.error("Tidak ada transaksi untuk diunduh pada periode ini.");
      return;
    }

    const previousTitle = document.title;
    document.title = `laporan-keysha-kebaya_${startKey}_sd_${endKey}`;

    const restoreTitle = () => {
      document.title = previousTitle;
    };

    window.addEventListener("afterprint", restoreTitle, { once: true });
    window.print();
    setTimeout(restoreTitle, 1500);
  };

  return (
    <div className="flex flex-col pb-[calc(6rem+env(safe-area-inset-bottom))] print:pb-0">
      <style>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 12mm;
          }
          html,
          body {
            background: var(--card) !important;
            color: var(--foreground) !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            max-width: none !important;
            overflow: visible !important;
          }
          div:has(.report-print-root),
          main:has(.report-print-root) {
            width: 100% !important;
            max-width: none !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            overflow-x: visible !important;
          }
          .report-print-root,
          .report-print-root * {
            box-sizing: border-box !important;
          }
          .report-print-root {
            display: block !important;
            width: 100% !important;
            max-width: none !important;
          }
          .report-print-table {
            width: 100% !important;
            border-collapse: collapse !important;
            border-spacing: 0 !important;
            table-layout: fixed !important;
          }
          .report-print-table th,
          .report-print-table td {
            border: 1px solid var(--border) !important;
          }
        }
      `}</style>

      {/* Header Bersih (Non-Print) */}
      <AdminPageHeader title="Laporan">
        <div className="flex flex-col gap-2.5">
          {/* Quick Period Filter */}
          <div
            role="tablist"
            aria-label="Filter periode laporan"
            className="flex w-full items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {PERIOD_TABS.map((tab) => {
              const isActive = period === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setPeriod(tab.key)}
                  className={cn(
                    "shrink-0 cursor-pointer whitespace-nowrap px-3 py-1.5 text-caption font-medium transition-colors",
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

          {/* Custom Date Range Picker */}
          {period === "custom" ? (
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-label font-medium text-muted-foreground">
                  Dari Tanggal
                </span>
                <div className="relative flex h-9 items-center border border-border bg-card px-2.5 focus-within:border-primary">
                  <Calendar
                    className="mr-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground"
                    strokeWidth={1.75}
                  />
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="w-full bg-transparent text-caption text-foreground outline-none tabular-nums"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-label font-medium text-muted-foreground">
                  Sampai Tanggal
                </span>
                <div className="relative flex h-9 items-center border border-border bg-card px-2.5 focus-within:border-primary">
                  <Calendar
                    className="mr-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground"
                    strokeWidth={1.75}
                  />
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="w-full bg-transparent text-caption text-foreground outline-none tabular-nums"
                  />
                </div>
              </label>
            </div>
          ) : null}
        </div>
      </AdminPageHeader>

      {/* Konten Layar Mobile-First (Non-Print) */}
      <div className="flex flex-col gap-4 px-4 pt-4 print:hidden">
        {/* Periode Aktif Label */}
        <p className="text-caption text-muted-foreground tabular-nums">
          Periode laporan: {startKey} s/d {endKey} (hanya pesanan dibayar /
          diproses / dikirim / selesai)
        </p>

        {/* Summary Cards: Grid 2x2 */}
        <section className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1 border border-border bg-card p-3.5">
            <span className="text-caption text-muted-foreground">
              Total Omzet (Net Sales)
            </span>
            <span className="truncate text-h2 font-semibold text-primary tabular-nums">
              {formatRupiah(metrics.netSales)}
            </span>
          </div>

          <div className="flex flex-col gap-1 border border-border bg-card p-3.5">
            <span className="text-caption text-muted-foreground">
              Total Pesanan
            </span>
            <span className="text-h2 font-semibold text-primary tabular-nums">
              {metrics.totalOrders}
            </span>
          </div>

          <div className="flex flex-col gap-1 border border-border bg-card p-3.5">
            <span className="text-caption text-muted-foreground">
              Rata-rata Order (AOV)
            </span>
            <span className="truncate text-h2 font-semibold text-primary tabular-nums">
              {formatRupiah(metrics.aov)}
            </span>
          </div>

          <div className="flex flex-col gap-1 border border-border bg-card p-3.5">
            <span className="text-caption text-muted-foreground">
              Total Diskon Voucher
            </span>
            <span className="truncate text-h2 font-semibold text-status-action-text tabular-nums">
              {metrics.totalDiscount > 0
                ? `-${formatRupiah(metrics.totalDiscount)}`
                : formatRupiah(0)}
            </span>
          </div>
        </section>

        {/* Ringkasan Pembanding (Gross Sales, Ongkir, Uang Masuk Midtrans) */}
        <section className="flex flex-col divide-y divide-divider border border-border bg-card">
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <span className="text-caption text-muted-foreground">
              Penjualan Kotor (Gross Sales)
            </span>
            <span className="text-base font-medium text-foreground tabular-nums">
              {formatRupiah(metrics.grossSales)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <span className="text-caption text-muted-foreground">
              Total Ongkir (Terkumpul)
            </span>
            <span className="text-base font-medium text-foreground tabular-nums">
              {formatRupiah(metrics.totalShipping)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 bg-background px-3.5 py-2.5">
            <span className="text-caption font-medium text-primary">
              Total Uang Masuk (Midtrans)
            </span>
            <span className="text-base font-semibold text-primary tabular-nums">
              {formatRupiah(metrics.grossCollected)}
            </span>
          </div>
        </section>

        {/* Empty State jika belum ada transaksi pada periode */}
        {filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center gap-2 border border-dashed border-border bg-card px-4 py-14 text-center">
            <BarChart3
              className="h-10 w-10 text-placeholder"
              strokeWidth={1.25}
            />
            <p className="text-h3 font-medium text-primary">
              Belum ada transaksi valid
            </p>
            <p className="text-base text-muted-foreground">
              Tidak ditemukan pesanan yang sudah dibayar atau selesai pada
              periode yang dipilih.
            </p>
          </div>
        ) : (
          <>
            {/* Grafik Tren Pendapatan */}
            <ReportRevenueChart data={dailyTrend} />

            {/* Produk Terlaris (Top 5) */}
            <section className="flex flex-col gap-3 border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-h3 font-semibold text-foreground">
                  Produk Terlaris
                </h2>
                <span className="text-caption text-muted-foreground">
                  Top {topProducts.length}
                </span>
              </div>

              {topProducts.length === 0 ? (
                <p className="text-caption text-muted-foreground">
                  Belum ada data item produk terjual.
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-divider">
                  {topProducts.map((product, index) => (
                    <div
                      key={product.key}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="w-5 shrink-0 text-caption font-semibold text-muted-foreground tabular-nums">
                          #{index + 1}
                        </span>

                        <div className="relative size-11 shrink-0 overflow-hidden border border-divider bg-muted">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-placeholder">
                              <Package className="h-4 w-4" strokeWidth={1.5} />
                            </div>
                          )}
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <p className="truncate text-base font-medium text-primary">
                            {product.name}
                          </p>
                          <p className="text-caption text-muted-foreground tabular-nums">
                            {product.quantitySold} terjual
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 text-base font-semibold text-primary tabular-nums">
                        {formatRupiah(product.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Ringkasan Transaksi */}
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-h3 font-semibold text-foreground">
                  Ringkasan Transaksi
                </h2>
                <span className="text-caption text-muted-foreground tabular-nums">
                  {filteredOrders.length} transaksi
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {filteredOrders.map((order) => {
                  const statusMeta = getOrderStatusMeta(order.status);
                  const netSales = order.subtotal - order.discount_amount;

                  return (
                    <Link
                      key={order.id}
                      href={`/admin/pesanan/${order.id}`}
                      className="flex items-center justify-between gap-3 border border-border bg-card p-3.5 transition-colors hover:border-primary"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-base font-semibold text-primary tabular-nums">
                            {order.order_number}
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5 text-label font-semibold",
                              statusMeta.badgeClass
                            )}
                          >
                            {statusMeta.label}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-caption text-muted-foreground">
                          <span className="truncate font-medium text-foreground">
                            {order.customer_name}
                          </span>
                          <span>•</span>
                          <span className="tabular-nums">
                            {formatReportDateTime(order.created_at)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-caption tabular-nums">
                          <span className="text-muted-foreground">
                            Net Sales:{" "}
                            <span className="font-semibold text-primary">
                              {formatRupiah(netSales)}
                            </span>
                          </span>
                          <span className="text-muted-foreground">
                            Total Bayar:{" "}
                            <span className="font-medium text-foreground">
                              {formatRupiah(order.total_amount)}
                            </span>
                          </span>
                        </div>
                      </div>

                      <ChevronRight
                        className="h-5 w-5 shrink-0 text-muted-foreground"
                        strokeWidth={1.75}
                      />
                    </Link>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>

      {/* Dokumen PDF A4 Landscape (Hanya tampil saat print / simpan sebagai PDF) */}
      <article className="report-print-root hidden bg-card text-foreground print:block print:w-full print:max-w-none print:overflow-visible print:bg-card print:pr-px">
        {/* Header Brand Keysha Kebaya */}
        <header className="flex items-end justify-between border-b-2 border-primary pb-4">
          <div className="flex flex-col gap-1.5">
            <img
              src="/logo.svg"
              alt="Keysha Kebaya"
              className="h-8 w-auto object-contain object-left"
            />
            <p className="text-h3 font-medium text-foreground">
              Laporan Penjualan &amp; Keuangan
            </p>
          </div>
          <div className="flex flex-col items-end gap-0.5 text-right">
            <span className="text-caption font-medium text-primary">
              Periode: {activePeriodLabel}
            </span>
            <span className="text-caption text-muted-foreground tabular-nums">
              {startKey} s/d {endKey}
            </span>
            <span className="text-label text-muted-foreground">
              Status dihitung: Dibayar, Dikemas, Dikirim, Selesai
            </span>
          </div>
        </header>

        {/* Ringkasan Metrik Keuangan */}
        <section className="mt-5 flex flex-col gap-2">
          <h2 className="text-h3 font-semibold text-primary">
            Ringkasan Metrik
          </h2>
          <div className="grid grid-cols-4 border border-border">
            <div className="flex flex-col gap-0.5 p-3">
              <span className="text-label text-muted-foreground">
                Total Omzet (Net Sales)
              </span>
              <span className="text-h3 font-semibold text-primary tabular-nums">
                {formatRupiah(metrics.netSales)}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 border-l border-border p-3">
              <span className="text-label text-muted-foreground">
                Total Pesanan
              </span>
              <span className="text-h3 font-semibold text-primary tabular-nums">
                {metrics.totalOrders}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 border-l border-border p-3">
              <span className="text-label text-muted-foreground">
                Rata-rata Order (AOV)
              </span>
              <span className="text-h3 font-semibold text-primary tabular-nums">
                {formatRupiah(metrics.aov)}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 border-l border-border p-3">
              <span className="text-label text-muted-foreground">
                Total Diskon Voucher
              </span>
              <span className="text-h3 font-semibold text-status-action-text tabular-nums">
                {metrics.totalDiscount > 0
                  ? `-${formatRupiah(metrics.totalDiscount)}`
                  : formatRupiah(0)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 border border-t-0 border-border bg-background">
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <span className="text-label text-muted-foreground">
                Penjualan Kotor
              </span>
              <span className="text-caption font-semibold text-foreground tabular-nums">
                {formatRupiah(metrics.grossSales)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-l border-border px-3 py-2">
              <span className="text-label text-muted-foreground">
                Total Ongkir
              </span>
              <span className="text-caption font-semibold text-foreground tabular-nums">
                {formatRupiah(metrics.totalShipping)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-l border-border px-3 py-2">
              <span className="text-label font-medium text-primary">
                Total Uang Masuk (Midtrans)
              </span>
              <span className="text-caption font-semibold text-primary tabular-nums">
                {formatRupiah(metrics.grossCollected)}
              </span>
            </div>
          </div>
        </section>

        {/* Tabel Top 5 Produk Terlaris */}
        <section className="mt-5 flex flex-col gap-2">
          <h2 className="text-h3 font-semibold text-primary">
            Top 5 Produk Terlaris
          </h2>
          <table className="report-print-table w-full border-collapse border border-border text-caption">
            <thead>
              <tr className="bg-secondary text-left text-secondary-foreground">
                <th className="w-10 border border-border px-2.5 py-2 font-semibold">
                  No
                </th>
                <th className="border border-border px-2.5 py-2 font-semibold">
                  Nama Produk
                </th>
                <th className="w-24 border border-border px-2.5 py-2 text-right font-semibold">
                  Terjual
                </th>
                <th className="w-32 border border-border px-2.5 py-2 text-right font-semibold">
                  Omzet Produk
                </th>
              </tr>
            </thead>
            <tbody>
              {topProducts.map((product, index) => (
                <tr key={product.key}>
                  <td className="border border-border px-2.5 py-1.5 text-center tabular-nums">
                    {index + 1}
                  </td>
                  <td className="border border-border px-2.5 py-1.5 font-medium text-primary">
                    {product.name}
                  </td>
                  <td className="border border-border px-2.5 py-1.5 text-right tabular-nums">
                    {product.quantitySold}
                  </td>
                  <td className="border border-border px-2.5 py-1.5 text-right font-medium tabular-nums">
                    {formatRupiah(product.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Tabel Ringkasan Transaksi */}
        <section className="mt-5 flex flex-col gap-2">
          <h2 className="text-h3 font-semibold text-primary">
            Ringkasan Transaksi ({filteredOrders.length})
          </h2>
          <table className="report-print-table w-full border-collapse border border-border text-caption">
            <colgroup>
              <col className="w-[15%]" />
              <col className="w-[13%]" />
              <col className="w-[18%]" />
              <col className="w-[8%]" />
              <col className="w-[9%]" />
              <col className="w-[8%]" />
              <col className="w-[9%]" />
              <col className="w-[10%]" />
              <col className="w-[10%]" />
            </colgroup>
            <thead>
              <tr className="bg-secondary text-left text-secondary-foreground">
                <th className="whitespace-nowrap border border-border px-2 py-2 font-semibold">
                  No. Pesanan
                </th>
                <th className="whitespace-nowrap border border-border px-2 py-2 font-semibold">
                  Tanggal
                </th>
                <th className="border border-border px-2 py-2 font-semibold">
                  Pelanggan
                </th>
                <th className="whitespace-nowrap border border-border px-2 py-2 font-semibold">
                  Status
                </th>
                <th className="whitespace-nowrap border border-border px-2 py-2 text-right font-semibold">
                  Subtotal
                </th>
                <th className="whitespace-nowrap border border-border px-2 py-2 text-right font-semibold">
                  Diskon
                </th>
                <th className="whitespace-nowrap border border-border px-2 py-2 text-right font-semibold">
                  Ongkir
                </th>
                <th className="whitespace-nowrap border border-border px-2 py-2 text-right font-semibold">
                  Net Sales
                </th>
                <th className="whitespace-nowrap border border-border px-2 py-2 text-right font-semibold">
                  Total Bayar
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => {
                const statusMeta = getOrderStatusMeta(order.status);
                const netSales = order.subtotal - order.discount_amount;
                return (
                  <tr key={order.id}>
                    <td className="whitespace-nowrap border border-border px-2 py-1.5 font-medium text-primary tabular-nums">
                      {order.order_number}
                    </td>
                    <td className="whitespace-nowrap border border-border px-2 py-1.5 tabular-nums">
                      {formatReportDateTime(order.created_at)}
                    </td>
                    <td className="border border-border px-2 py-1.5">
                      {order.customer_name}
                    </td>
                    <td className="whitespace-nowrap border border-border px-2 py-1.5">
                      {statusMeta.label}
                    </td>
                    <td className="whitespace-nowrap border border-border px-2 py-1.5 text-right tabular-nums">
                      {formatRupiah(order.subtotal)}
                    </td>
                    <td className="whitespace-nowrap border border-border px-2 py-1.5 text-right tabular-nums">
                      {order.discount_amount > 0
                        ? `-${formatRupiah(order.discount_amount)}`
                        : formatRupiah(0)}
                    </td>
                    <td className="whitespace-nowrap border border-border px-2 py-1.5 text-right tabular-nums">
                      {formatRupiah(order.shipping_cost)}
                    </td>
                    <td className="whitespace-nowrap border border-border px-2 py-1.5 text-right font-semibold text-primary tabular-nums">
                      {formatRupiah(netSales)}
                    </td>
                    <td className="whitespace-nowrap border border-border px-2 py-1.5 text-right tabular-nums">
                      {formatRupiah(order.total_amount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </article>

      {/* Sticky Bottom Action Button (Non-Print) */}
      <footer className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md border-t border-divider bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] print:hidden">
        <button
          type="button"
          onClick={handleDownloadPdf}
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-primary px-4 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <FileDown className="h-4 w-4" strokeWidth={1.75} />
          <span>Download Laporan PDF</span>
        </button>
      </footer>
    </div>
  );
}
