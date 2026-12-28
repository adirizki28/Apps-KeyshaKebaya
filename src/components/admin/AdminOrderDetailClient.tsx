"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  Printer,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import type { AdminOrderWithItems } from "@/components/admin/AdminPesananClient";
import { Badge } from "@/components/ui/badge";
import {
  formatCourierLabel,
  formatDateTimeWIB,
  getOrderStatusMeta,
} from "@/lib/order-utils";
import { cn, formatRupiah } from "@/lib/utils";
import type { OrderStatus } from "@/types/database";

export function AdminOrderDetailClient({
  initialOrder,
}: {
  initialOrder: AdminOrderWithItems;
}) {
  const [order, setOrder] = useState<AdminOrderWithItems>(initialOrder);
  const [breakdownOpen, setBreakdownOpen] = useState(true);
  const [isCallingCourier, setIsCallingCourier] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  const handleMarkCompleted = async () => {
    if (isCompleting) return;
    setIsCompleting(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/complete`, {
        method: "POST",
      });
      const data = (await res.json()) as { status?: OrderStatus; error?: string };

      if (!res.ok) {
        toast.error(data.error ?? "Gagal menandai pesanan selesai.");
        return;
      }

      setOrder((prev) => ({
        ...prev,
        status: "delivered",
      }));
      toast.success("Pesanan berhasil ditandai selesai.");
    } catch {
      toast.error("Tidak dapat terhubung ke server.");
    } finally {
      setIsCompleting(false);
    }
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} berhasil disalin.`);
    } catch {
      toast.error(`Gagal menyalin ${label.toLowerCase()}.`);
    }
  };

  const handleCallCourier = async () => {
    if (isCallingCourier) return;
    setIsCallingCourier(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/ship`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        error?: string;
        biteship_order_id?: string | null;
        tracking_number?: string | null;
        shipping_courier?: string | null;
        shipping_service?: string | null;
        status?: OrderStatus;
      };

      if (!res.ok) {
        toast.error(data.error ?? "Gagal memanggil kurir.");
        return;
      }

      setOrder((prev) => ({
        ...prev,
        biteship_order_id: data.biteship_order_id ?? prev.biteship_order_id,
        tracking_number: data.tracking_number ?? prev.tracking_number,
        shipping_courier: data.shipping_courier ?? prev.shipping_courier,
        shipping_service: data.shipping_service ?? prev.shipping_service,
        status: data.status ?? "shipped",
      }));
      toast.success("Resi berhasil diterbitkan & pickup kurir telah dijadwalkan!");
    } catch {
      toast.error("Tidak dapat terhubung ke server.");
    } finally {
      setIsCallingCourier(false);
    }
  };

  const s = String(order.status).toLowerCase();
  const isPending = s === "pending" || s === "unpaid" || s === "belum bayar";
  const isCancelled = s === "cancelled" || s === "expired" || s === "refunded";
  const isPaidForPacking =
    s === "paid" || s === "settlement" || s === "processing";
  const isNeedPacking = isPaidForPacking && !order.tracking_number;
  const hasTracking = Boolean(order.tracking_number) && !isCancelled && !isPending;

  const statusMeta = isNeedPacking
    ? {
        label: "Perlu Dikemas",
        badgeClass: "bg-status-warning-bg text-status-warning-text",
      }
    : getOrderStatusMeta(order.status as OrderStatus);

  const isDelivered = s === "delivered";
  const hasBiteshipOrder = Boolean(order.biteship_order_id);
  const rawShippingStatus = String(
    (order as unknown as { shipping_status?: string | null }).shipping_status ??
      ""
  ).toLowerCase();
  const isPickedUp =
    rawShippingStatus === "picked" ||
    rawShippingStatus === "picking_up" ||
    rawShippingStatus === "dropping_off" ||
    rawShippingStatus === "in_transit" ||
    rawShippingStatus === "delivered";

  const { courierLabel, serviceLabel } = formatCourierLabel(
    order.shipping_courier,
    order.shipping_service
  );

  const pickupRequestedAt = order.updated_at || order.created_at;

  const shippingBanner = isDelivered
    ? {
        title: "Pesanan Selesai — Paket Diterima Pembeli",
        subtitle: `Paket telah diterima pelanggan melalui ${courierLabel || "kurir"}.`,
        className: "border-status-success-text/20 bg-status-success-bg text-status-success-text",
        showPickupTime: hasBiteshipOrder,
      }
    : hasTracking && hasBiteshipOrder && !isPickedUp
      ? {
          title: "Sudah Request Pickup — Menunggu Kurir",
          subtitle: `Menunggu penjemputan kurir ${courierLabel || "J&T Express"}.`,
          className: "border-status-success-text/20 bg-status-success-bg text-status-success-text",
          showPickupTime: true,
        }
      : hasTracking
        ? {
            title: "Paket Sudah Dijemput Kurir",
            subtitle: `Paket sedang dalam proses pengiriman bersama ${courierLabel || "kurir"}.`,
            className: "border-status-info-text/20 bg-status-info-bg text-status-info-text",
            showPickupTime: hasBiteshipOrder,
          }
        : isNeedPacking
          ? {
              title: "Menunggu Diproses / Belum Panggil Kurir",
              subtitle:
                "Pesanan sudah dibayar. Tekan tombol \"Panggil Kurir (Request Pickup)\" di bawah untuk menerbitkan resi.",
              className: "border-status-warning-text/20 bg-status-warning-bg text-status-warning-text",
            }
          : null;

  const fullAddress = [
    order.shipping_address,
    order.shipping_city,
    order.shipping_province,
    order.shipping_postal_code,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="flex flex-col">
      <AdminPageHeader
        title="Detail Pesanan"
        showBack
        backHref="/admin/pesanan"
      />
      <div className="flex flex-col gap-5 px-4 py-4 pb-[calc(11.5rem+env(safe-area-inset-bottom))]">
      {/* Summary Header Card */}
      <section className="flex flex-col gap-2 bg-background p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-caption text-muted-foreground">
            Waktu Pemesanan{" "}
            <span className="text-primary">
              {formatDateTimeWIB(order.created_at)}
            </span>
          </p>
          <Badge
            className={cn(
              "h-auto shrink-0 rounded-none border-0 px-2 py-1 text-label font-semibold",
              statusMeta.badgeClass
            )}
          >
            {statusMeta.label}
          </Badge>
        </div>

        <div className="flex items-center gap-2 text-h3 font-medium text-primary">
          <span>No. Pesanan {order.order_number}</span>
          <button
            type="button"
            onClick={() => void handleCopy(order.order_number, "No. Pesanan")}
            className="cursor-pointer border border-border bg-card px-2.5 py-0.5 text-caption font-normal text-primary transition-colors hover:bg-secondary"
          >
            Salin
          </button>
        </div>
      </section>

      {/* Status Pengiriman / Pickup */}
      {shippingBanner ? (
        <section
          className={cn(
            "flex flex-col gap-2 border p-3.5",
            shippingBanner.className
          )}
        >
          <div className="flex items-start gap-2.5">
            <Truck className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="text-caption font-medium opacity-80">
                Status Pengiriman
              </p>
              <p className="text-h3 font-semibold leading-snug">
                {shippingBanner.title}
              </p>
              <p className="text-caption leading-relaxed opacity-90">
                {shippingBanner.subtitle}
              </p>
            </div>
          </div>

          {shippingBanner.showPickupTime ? (
            <div className="flex flex-col gap-1 border-t border-current/15 pt-2 text-caption">
              <div className="flex items-center justify-between gap-2">
                <span className="opacity-80">Waktu Request Pickup</span>
                <span className="font-medium tabular-nums">
                  {formatDateTimeWIB(pickupRequestedAt)}
                </span>
              </div>
              {order.tracking_number ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="opacity-80">Nomor Resi</span>
                  <span className="font-mono font-semibold">
                    {order.tracking_number}
                  </span>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Informasi Pengiriman */}
      <section className="flex flex-col gap-3 border-b border-divider pb-5">
        <h2 className="text-h3 font-medium text-primary">
          Informasi Pengiriman
        </h2>

        <div className="flex flex-col gap-3 text-base">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Kurir</span>
            <div className="flex items-center gap-1.5 font-semibold text-primary">
              <Truck className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{courierLabel || "-"}</span>
              {serviceLabel ? (
                <span className="text-caption font-normal text-muted-foreground">
                  {serviceLabel}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="shrink-0 text-muted-foreground">Nama Penerima</span>
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-primary">{order.customer_name}</span>
              <button
                type="button"
                onClick={() =>
                  void handleCopy(order.customer_name, "Nama Penerima")
                }
                className="shrink-0 cursor-pointer border border-accent px-2.5 py-0.5 text-caption text-accent transition-opacity hover:opacity-80"
              >
                Salin
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="shrink-0 text-muted-foreground">
              Nomor Penerima
            </span>
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-primary">
                {order.customer_phone}
              </span>
              <button
                type="button"
                onClick={() =>
                  void handleCopy(order.customer_phone, "Nomor Penerima")
                }
                className="shrink-0 cursor-pointer border border-accent px-2.5 py-0.5 text-caption text-accent transition-opacity hover:opacity-80"
              >
                Salin
              </button>
            </div>
          </div>

          <div className="flex items-start justify-between gap-3">
            <span className="shrink-0 text-muted-foreground">Alamat</span>
            <div className="flex min-w-0 flex-1 items-start justify-end gap-2">
              <p className="text-right leading-snug text-primary">
                {fullAddress}
              </p>
              <button
                type="button"
                onClick={() => void handleCopy(fullAddress, "Alamat")}
                className="shrink-0 cursor-pointer border border-accent px-2.5 py-0.5 text-caption text-accent transition-opacity hover:opacity-80"
              >
                Salin
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Daftar Item */}
      <section className="flex flex-col gap-2">
        <h2 className="text-h3 font-medium text-primary">Pesanan</h2>
        <div className="flex flex-col divide-y divide-divider border-y border-divider">
          {order.order_items.map((item) => {
            const thumb = item.products?.images?.[0] ?? null;
            const variant = [item.size, item.color].filter(Boolean).join(" • ");

            return (
              <div key={item.id} className="flex items-start gap-3 py-3">
                <div className="relative size-[76px] shrink-0 overflow-hidden bg-muted">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={item.product_name}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="flex h-[76px] min-w-0 flex-1 flex-col justify-between">
                  <div className="flex flex-col gap-0.5">
                    <p className="truncate text-h3 font-medium text-primary">
                      {item.product_name}
                    </p>
                    {variant ? (
                      <p className="truncate text-caption text-muted-foreground">
                        {variant}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between text-base text-primary">
                    <span>{formatRupiah(item.unit_price)}</span>
                    <span className="font-medium">x {item.quantity}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Rincian Pesanan */}
      <section className="flex flex-col gap-2">
        <h2 className="text-h3 font-medium text-primary">Rincian Pesanan</h2>

        {breakdownOpen ? (
          <div className="flex flex-col gap-1 text-base">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="text-primary">
                {formatRupiah(order.subtotal)}
              </span>
            </div>
            {order.discount_amount > 0 ? (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Diskon</span>
                <span className="text-primary">
                  - {formatRupiah(order.discount_amount)}
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Ongkos Kirim</span>
              <span className="text-primary">
                {formatRupiah(order.shipping_cost)}
              </span>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setBreakdownOpen((prev) => !prev)}
          className="flex cursor-pointer items-center justify-between pt-1 text-h3 font-medium text-primary"
        >
          <span>Total</span>
          <span className="flex items-center gap-2">
            <span>{formatRupiah(order.total_amount)}</span>
            {breakdownOpen ? (
              <ChevronUp className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
            )}
          </span>
        </button>
      </section>
      </div>

      {/* Sticky Footer Action (Ketat berdasarkan status pembayaran & resi) */}
      {!isCancelled ? (
        <div className="fixed right-0 bottom-0 left-0 z-30 flex justify-center">
          <div className="w-full max-w-md border-t border-divider bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {hasTracking ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between border border-divider bg-background px-3 py-2 text-base">
                  <div className="flex flex-col">
                    <span className="text-caption text-muted-foreground">
                      Nomor Resi
                    </span>
                    <span className="font-mono font-semibold text-primary">
                      {order.tracking_number}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(order.tracking_number!, "Nomor Resi")
                    }
                    className="flex cursor-pointer items-center gap-1 border border-accent bg-card px-2.5 py-1 text-caption text-accent transition-opacity hover:opacity-80"
                  >
                    <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Salin</span>
                  </button>
                </div>

                {!isDelivered ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      href={`/admin/pesanan/${order.id}/label`}
                      className="flex h-11 items-center justify-center gap-2 bg-primary px-3 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
                    >
                      <Printer className="h-4 w-4" strokeWidth={1.5} />
                      <span>Cetak Resi</span>
                    </Link>

                    <button
                      type="button"
                      disabled={isCompleting}
                      onClick={() => void handleMarkCompleted()}
                      className="flex h-11 cursor-pointer items-center justify-center gap-1.5 border border-border bg-card px-3 text-base font-normal text-primary transition-colors hover:border-primary hover:bg-secondary disabled:opacity-60"
                    >
                      {isCompleting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : null}
                      <span>Tandai Selesai</span>
                    </button>
                  </div>
                ) : (
                  <div className="border border-status-success-text/20 bg-status-success-bg px-4 py-2.5 text-center text-caption font-medium text-status-success-text">
                    Pesanan telah selesai &amp; diterima pembeli.
                  </div>
                )}
              </div>
            ) : isNeedPacking ? (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={isCallingCourier}
                  onClick={() => void handleCallCourier()}
                  className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {isCallingCourier ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Truck className="h-4 w-4" strokeWidth={1.5} />
                  )}
                  <span>
                    {isCallingCourier
                      ? "Memproses Resi & Pickup..."
                      : "Panggil Kurir (Request Pickup)"}
                  </span>
                </button>
                <p className="text-center text-caption text-muted-foreground">
                  Nomor resi otomatis terbit dan kurir akan menjemput sesuai
                  jadwal.
                </p>
              </div>
            ) : isPending ? (
              <div className="border border-divider bg-background px-4 py-3 text-center text-caption text-muted-foreground">
                Menunggu pembayaran pelanggan. Pengiriman dapat diproses setelah
                pesanan lunas.
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
