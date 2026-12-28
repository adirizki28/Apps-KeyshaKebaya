"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, Copy, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import {
  PERIOD_OPTIONS,
  formatOrderDateShort,
  formatOrderDateTimeCompact,
  getInitials,
  isCountableOrderStatus,
  isOrderInPeriod,
  type CustomerPeriodFilter,
  type CustomerProfileDetail,
} from "@/lib/admin-customer";
import { getOrderStatusMeta } from "@/lib/order-utils";
import { cn, formatRupiah } from "@/lib/utils";

export function AdminCustomerDetailClient({
  customer,
  referenceNowMs,
}: {
  customer: CustomerProfileDetail;
  referenceNowMs: number;
}) {
  const [period, setPeriod] = useState<CustomerPeriodFilter>("all");

  const filteredOrders = useMemo(
    () =>
      customer.orders.filter((order) =>
        isOrderInPeriod(order.created_at, period, referenceNowMs)
      ),
    [customer.orders, period, referenceNowMs]
  );

  const summary = useMemo(() => {
    const countable = filteredOrders.filter((order) =>
      isCountableOrderStatus(order.status)
    );
    const totalOrders = countable.length;
    const totalSpent = countable.reduce(
      (acc, order) => acc + order.total_amount,
      0
    );
    const latestOrder =
      filteredOrders.length > 0 ? filteredOrders[0].created_at : null;

    return {
      totalOrders,
      totalSpent,
      lastOrderAt: latestOrder,
    };
  }, [filteredOrders]);

  const handleCopy = async (value: string | null, label: string) => {
    if (!value) {
      toast.error(`${label} belum tersedia.`);
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} berhasil disalin.`);
    } catch {
      toast.error(`Gagal menyalin ${label}.`);
    }
  };

  const isMember = customer.segment === "member";

  return (
    <div className="flex min-h-dvh flex-col bg-card pb-10">
      <AdminPageHeader
        title="Profil Pelanggan"
        showBack
        backHref="/admin/customers"
      />

      <div className="flex flex-col gap-4 px-4 pt-4">
        {/* Card Info Kontak Pelanggan */}
        <section className="flex flex-col gap-4 border border-border bg-card p-4">
          {/* Baris Atas: Avatar, Nama, Badge Status */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-h2 font-medium text-primary">
                {customer.avatar_url ? (
                  <img
                    src={customer.avatar_url}
                    alt={customer.full_name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(customer.full_name)
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-serif text-h2 font-normal text-primary">
                  {customer.full_name}
                </h2>
                <p className="text-caption text-muted-foreground">
                  Bergabung {formatOrderDateShort(customer.created_at)}
                </p>
              </div>
            </div>

            <span
              className={cn(
                "shrink-0 px-2 py-0.5 text-caption font-medium",
                isMember
                  ? "bg-status-success-bg text-status-success-text"
                  : "bg-status-info-bg text-status-info-text"
              )}
            >
              {isMember ? "Member" : "Baru"}
            </span>
          </div>

          {/* Baris Nomor WhatsApp */}
          <div className="flex items-center justify-between gap-3 border-t border-divider pt-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-caption text-muted-foreground">
                Nomor WhatsApp
              </span>
              <span className="truncate text-base font-medium text-foreground tabular-nums">
                {customer.phone || "-"}
              </span>
            </div>

            <button
              type="button"
              disabled={!customer.phone}
              onClick={() =>
                void handleCopy(customer.phone, "Nomor WhatsApp")
              }
              className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 border border-border bg-background px-2.5 text-caption font-medium text-primary transition-colors hover:border-primary hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Salin</span>
            </button>
          </div>

          {/* Baris Tanggal Lahir & Jenis Kelamin */}
          <div className="grid grid-cols-2 gap-3 border-t border-divider pt-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-caption text-muted-foreground">
                Tanggal Lahir
              </span>
              <span className="text-base font-medium text-foreground tabular-nums">
                {formatOrderDateShort(customer.birth_date)}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 border-l border-divider pl-3">
              <span className="text-caption text-muted-foreground">
                Jenis Kelamin
              </span>
              <span className="text-base font-medium text-foreground">
                {customer.gender === "female"
                  ? "Perempuan"
                  : customer.gender === "male"
                    ? "Laki-laki"
                    : "-"}
              </span>
            </div>
          </div>

          {/* Baris Alamat */}
          <div className="flex items-start justify-between gap-3 border-t border-divider pt-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-caption text-muted-foreground">Alamat</span>
              <span className="text-base leading-relaxed text-foreground">
                {customer.address || "Alamat belum ditambahkan"}
              </span>
            </div>

            <button
              type="button"
              disabled={!customer.address}
              onClick={() => void handleCopy(customer.address, "Alamat")}
              className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 border border-border bg-background px-2.5 text-caption font-medium text-primary transition-colors hover:border-primary hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Salin</span>
            </button>
          </div>
        </section>

        {/* Section Ringkasan Belanja */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-h3 font-semibold text-foreground">
              Ringkasan Belanja
            </h2>

            <div className="relative shrink-0">
              <select
                aria-label="Filter periode ringkasan belanja"
                value={period}
                onChange={(e) =>
                  setPeriod(e.target.value as CustomerPeriodFilter)
                }
                className="h-8 appearance-none rounded-none border border-border bg-card pr-7 pl-2.5 text-caption font-medium text-primary outline-none transition-colors focus:border-primary"
              >
                {PERIOD_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.75}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 border border-border bg-card">
            <div className="flex flex-col gap-1 p-3">
              <span className="text-caption text-muted-foreground">
                Jumlah Pesanan
              </span>
              <span className="text-h3 font-semibold text-primary tabular-nums">
                {summary.totalOrders}
              </span>
            </div>

            <div className="flex flex-col gap-1 border-l border-divider p-3">
              <span className="text-caption text-muted-foreground">
                Total Belanja
              </span>
              <span className="truncate text-h3 font-semibold text-primary tabular-nums">
                {formatRupiah(summary.totalSpent)}
              </span>
            </div>

            <div className="flex flex-col gap-1 border-l border-divider p-3">
              <span className="text-caption text-muted-foreground">
                Order Terakhir
              </span>
              <span className="truncate text-h3 font-semibold text-primary tabular-nums">
                {formatOrderDateShort(summary.lastOrderAt)}
              </span>
            </div>
          </div>
        </section>

        {/* List Riwayat Pesanan */}
        <section className="flex flex-col gap-3">
          <h2 className="text-h3 font-semibold text-foreground">
            Riwayat Pesanan
          </h2>

          {filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center gap-2 border border-dashed border-border bg-card px-4 py-12 text-center">
              <ShoppingBag
                className="h-9 w-9 text-placeholder"
                strokeWidth={1.25}
              />
              <p className="text-base font-medium text-primary">
                Belum ada pesanan pada periode ini
              </p>
              <p className="text-caption text-muted-foreground">
                Coba ubah filter periode untuk melihat riwayat pesanan lainnya.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredOrders.map((order) => {
                const statusMeta = getOrderStatusMeta(order.status);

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

                      <p className="text-caption text-muted-foreground tabular-nums">
                        {formatOrderDateTimeCompact(order.created_at)}
                      </p>

                      <p className="text-base text-foreground tabular-nums">
                        Total Pesanan ({order.product_count} Produk) :{" "}
                        <span className="font-semibold text-primary">
                          {formatRupiah(order.total_amount)}
                        </span>
                      </p>
                    </div>

                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-muted-foreground"
                      strokeWidth={1.75}
                    />
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
