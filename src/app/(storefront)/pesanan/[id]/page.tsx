"use client";

import { Suspense, use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Headset,
  Loader2,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import type { TrackingHistoryItem } from "@/app/api/shipping/tracking/[orderId]/route";
import { CancelOrderDialog } from "@/components/storefront/CancelOrderDialog";
import { Header } from "@/components/storefront/Header";
import { PAYMENT_METHOD_LABELS } from "@/components/storefront/CheckoutPayment";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ORDER_COMPLETED_TIMELINE_NOTE,
  buildWhatsAppUrl,
  formatCourierLabel,
  formatDateTimeWIB,
  getOrderStatusMeta,
  translateTrackingNote,
} from "@/lib/order-utils";
import { cn, formatRupiah } from "@/lib/utils";
import type { Order, OrderItem } from "@/types/database";

interface OrderItemWithProduct extends OrderItem {
  products?: { images?: string[] | null; name?: string | null } | null;
}

interface OrderDetail extends Order {
  order_items: OrderItemWithProduct[];
}

const TRACKING_STEPS = [
  { key: "pending", label: "Menunggu\nPembayaran" },
  { key: "processing", label: "Sedang\nDisiapkan" },
  { key: "shipped", label: "Dikirim" },
  { key: "delivered", label: "Selesai" },
] as const;

function getStepIndex(status: string): number {
  const s = status.toLowerCase();
  if (s === "delivered" || s === "completed" || s === "selesai") return 3;
  if (s === "shipped" || s === "dikirim") return 2;
  if (s === "paid" || s === "processing" || s === "dikemas") return 1;
  if (s === "pending" || s === "unpaid" || s === "belum bayar") return 0;
  return -1;
}

function DetailPesananContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [whatsappNumber, setWhatsappNumber] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [breakdownOpen, setBreakdownOpen] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [confirmReceiveOpen, setConfirmReceiveOpen] = useState(false);
  const [isConfirmingReceive, setIsConfirmingReceive] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [trackingHistory, setTrackingHistory] = useState<TrackingHistoryItem[]>(
    []
  );
  const [trackingMessage, setTrackingMessage] = useState<string | null>(null);
  const [loadingTracking, setLoadingTracking] = useState(false);

  const loadOrder = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/orders/${id}`, {
        cache: "no-store",
      });

      if (res.status === 401) {
        router.replace(`/login?next=/pesanan/${id}`);
        return;
      }

      const payload = (await res.json()) as {
        order?: OrderDetail;
        whatsapp_number?: string | null;
        error?: string;
      };

      if (!res.ok || !payload.order) {
        const message = payload.error ?? "Gagal memuat detail pesanan.";
        console.error("[DetailPesananPage] Load order failed:", message);
        setLoadError(message);
        setOrder(null);
        return;
      }

      setOrder({
        ...payload.order,
        order_items: payload.order.order_items ?? [],
      });
      setWhatsappNumber(payload.whatsapp_number ?? null);
    } catch (err) {
      console.error("[DetailPesananPage] Network/unexpected error:", err);
      setLoadError("Gagal terhubung ke server untuk memuat detail pesanan.");
      setOrder(null);
    } finally {
      setIsLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    if (!order?.tracking_number) {
      setTrackingHistory([]);
      setTrackingMessage(null);
      return;
    }

    let active = true;
    async function loadTracking() {
      setLoadingTracking(true);
      try {
        const res = await fetch(`/api/shipping/tracking/${order!.id}`, {
          cache: "no-store",
        });
        const data = (await res.json()) as {
          history?: TrackingHistoryItem[];
          message?: string;
        };
        if (!active) return;
        setTrackingHistory(Array.isArray(data.history) ? data.history : []);
        setTrackingMessage(
          "Riwayat pelacakan belum tersedia. Silakan cek kembali secara berkala."
        );
      } catch {
        if (active) {
          setTrackingMessage(
            "Riwayat pelacakan belum tersedia. Silakan cek kembali secara berkala."
          );
        }
      } finally {
        if (active) setLoadingTracking(false);
      }
    }

    void loadTracking();
    return () => {
      active = false;
    };
  }, [order?.id, order?.tracking_number]);

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} berhasil disalin.`);
    } catch {
      toast.error(`Gagal menyalin ${label.toLowerCase()}.`);
    }
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    setIsCancelling(true);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });

      const data = (await res.json()) as { status?: string; error?: string };

      if (!res.ok) {
        toast.error(data.error ?? "Gagal membatalkan pesanan.");
        return;
      }

      setOrder((prev) => (prev ? { ...prev, status: "cancelled" } : prev));
      setCancelOpen(false);
      toast.success("Pesanan berhasil dibatalkan.");
    } catch {
      toast.error("Terjadi kesalahan saat membatalkan pesanan.");
    } finally {
      setIsCancelling(false);
    }
  };

  const isPending =
    order !== null &&
    ["pending", "unpaid", "belum bayar", "menunggu pembayaran"].includes(
      String(order.status).toLowerCase()
    );

  const isShipped = order !== null && order.status === "shipped";
  const isDelivered = order !== null && order.status === "delivered";

  const handleConfirmReceived = async () => {
    if (!order || isConfirmingReceive) return;
    setIsConfirmingReceive(true);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete" }),
      });
      const data = (await res.json()) as { status?: string; error?: string };

      if (!res.ok) {
        toast.error(data.error ?? "Gagal mengonfirmasi pesanan diterima.");
        return;
      }

      setOrder((prev) => (prev ? { ...prev, status: "delivered" } : prev));
      setConfirmReceiveOpen(false);
      toast.success("Terima kasih! Pesanan telah selesai.");
    } catch {
      toast.error("Tidak dapat terhubung ke server.");
    } finally {
      setIsConfirmingReceive(false);
    }
  };

  const canCancel =
    order !== null &&
    (isPending || order.status === "paid" || order.status === "processing");

  const paymentMethodLabel = order?.payment_method
    ? (PAYMENT_METHOD_LABELS[order.payment_method] ?? order.payment_method)
    : null;

  const statusMeta = order ? getOrderStatusMeta(order.status) : null;
  const adminWaUrl = buildWhatsAppUrl(
    whatsappNumber,
    order
      ? `Halo Admin Keysha Kebaya, saya ingin bertanya tentang pesanan #${order.order_number}.`
      : "Halo Admin Keysha Kebaya, saya ingin bertanya tentang pesanan saya."
  );

  const fullAddressText = order
    ? [
        order.shipping_address,
        order.shipping_city,
        order.shipping_province,
        order.shipping_postal_code,
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-card pb-[calc(7.5rem+env(safe-area-inset-bottom))] text-foreground">
      <Header variant="subpage" title="Detail Pesanan" backHref="/pesanan" />

      {isLoading ? (
        <div className="flex flex-col gap-4 p-4">
          <div className="h-16 w-full animate-pulse bg-muted" />
          <div className="h-24 w-full animate-pulse bg-muted" />
          <div className="h-24 w-full animate-pulse bg-muted" />
          <div className="h-28 w-full animate-pulse bg-muted" />
        </div>
      ) : !order || !statusMeta ? (
        <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
          <p className="text-h3 font-medium text-foreground">
            Pesanan tidak ditemukan
          </p>
          {loadError ? (
            <p className="bg-status-action-bg px-3 py-2 text-base text-status-action-text">
              {loadError}
            </p>
          ) : null}
          <p className="text-base text-muted-foreground">
            Pesanan yang Anda cari tidak tersedia atau tidak dimiliki oleh akun
            ini.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5 px-4 py-4">
          {/* Status Banner */}
          <div className={cn("flex flex-col gap-1 p-4", statusMeta.bannerClass)}>
            <p className="text-h3 font-medium">{statusMeta.bannerTitle}</p>
            {order.estimated_arrival ? (
              <p className="text-caption opacity-90">
                Estimasi tiba {order.estimated_arrival}
              </p>
            ) : null}
          </div>

          {/* Progress Stepper */}
          {(() => {
            const currentStep = getStepIndex(order.status);
            if (currentStep < 0) return null;

            return (
              <div className="border-b border-divider pb-5">
                <div className="relative flex items-start justify-between">
                  {/* Track Background */}
                  <div
                    aria-hidden="true"
                    className="absolute top-3 right-[12%] left-[12%] h-[2px] bg-divider"
                  />
                  {/* Track Active */}
                  <div
                    aria-hidden="true"
                    className="absolute top-3 left-[12%] h-[2px] bg-primary transition-all duration-300"
                    style={{
                      width: `${(currentStep / (TRACKING_STEPS.length - 1)) * 76}%`,
                    }}
                  />

                  {TRACKING_STEPS.map((step, index) => {
                    const isCompleted = index < currentStep;
                    const isCurrent = index === currentStep;
                    return (
                      <div
                        key={step.key}
                        className="relative z-10 flex w-1/4 flex-col items-center gap-1.5 text-center"
                      >
                        <div
                          className={cn(
                            "flex size-6 items-center justify-center border text-label font-semibold",
                            isCompleted || isCurrent
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card text-placeholder"
                          )}
                        >
                          {isCompleted ||
                          (isCurrent && order.status === "delivered") ? (
                            <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                          ) : (
                            index + 1
                          )}
                        </div>
                        <span
                          className={cn(
                            "whitespace-pre-line text-label leading-tight",
                            isCompleted || isCurrent
                              ? "font-semibold text-primary"
                              : "font-normal text-placeholder"
                          )}
                        >
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Info Pesanan */}
          <section className="flex flex-col gap-2 border-b border-divider pb-5 text-base">
            <div className="flex items-center justify-between gap-2">
              <span className="text-primary">No. Pesanan</span>
              <div className="flex items-center gap-2">
                <span className="font-medium text-primary">
                  {order.order_number}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(order.order_number, "No. Pesanan")
                  }
                  className="flex cursor-pointer items-center gap-1 border border-accent px-2.5 py-1 text-caption font-normal text-accent transition-colors hover:bg-background"
                >
                  <Copy className="h-3 w-3" strokeWidth={1.5} />
                  <span>Salin</span>
                </button>
              </div>
            </div>

            {paymentMethodLabel ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-placeholder">Metode Pembayaran</span>
                <span className="text-muted-foreground">
                  {paymentMethodLabel}
                </span>
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-2">
              <span className="text-placeholder">Waktu Pemesanan</span>
              <span className="text-muted-foreground">
                {formatDateTimeWIB(order.created_at)}
              </span>
            </div>
          </section>

          {/* Informasi Pengiriman */}
          {order.shipping_courier ||
          order.tracking_number ||
          order.status === "paid" ||
          order.status === "processing" ? (
            <section className="flex flex-col gap-2 border-b border-divider pb-5">
              <h2 className="text-h3 font-medium text-primary">
                Informasi Pengiriman
              </h2>

              {order.shipping_courier
                ? (() => {
                    const { courierLabel, serviceLabel } = formatCourierLabel(
                      order.shipping_courier,
                      order.shipping_service
                    );
                    return (
                      <div className="flex items-center gap-2 text-h3 font-semibold text-primary">
                        <Truck className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                        <span>{courierLabel}</span>
                        {serviceLabel ? (
                          <span className="text-caption font-normal text-muted-foreground">
                            {serviceLabel}
                          </span>
                        ) : null}
                      </div>
                    );
                  })()
                : null}

              {order.tracking_number ? (
                <div className="flex flex-col gap-3 pt-1">
                  <div className="flex items-center justify-between gap-2 text-base">
                    <span className="text-placeholder">No. Resi</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-medium text-primary">
                        {order.tracking_number}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(order.tracking_number!, "No. Resi")
                        }
                        className="cursor-pointer border border-accent px-2 py-0.5 text-caption text-accent transition-opacity hover:opacity-80"
                      >
                        Salin
                      </button>
                    </div>
                  </div>

                  {/* Timeline Pelacakan Biteship */}
                  {loadingTracking ? (
                    <div className="flex flex-col gap-2 pt-1">
                      <div className="h-4 w-2/3 animate-pulse bg-muted" />
                      <div className="h-4 w-1/2 animate-pulse bg-muted" />
                    </div>
                  ) : (() => {
                    const displayHistory: TrackingHistoryItem[] = [
                      ...(order.status === "delivered"
                        ? [
                            {
                              note: ORDER_COMPLETED_TIMELINE_NOTE,
                              updated_at:
                                order.updated_at || order.created_at,
                              status: "delivered",
                            },
                          ]
                        : []),
                      ...trackingHistory.map((item) => ({
                        ...item,
                        note: translateTrackingNote(item.status, item.note),
                      })),
                    ];

                    if (displayHistory.length === 0) {
                      return (
                        <p className="text-caption text-muted-foreground">
                          {trackingMessage ??
                            "Riwayat pelacakan belum tersedia. Silakan cek kembali secara berkala."}
                        </p>
                      );
                    }

                    return (
                      <ol className="flex flex-col gap-3 border-l border-divider pl-4">
                        {displayHistory.map((item, idx) => (
                          <li
                            key={`${item.updated_at}-${idx}`}
                            className="relative flex flex-col gap-0.5 text-caption"
                          >
                            <span
                              aria-hidden="true"
                              className={cn(
                                "absolute top-1 -left-[21px] size-2.5",
                                idx === 0 ? "bg-primary" : "bg-border"
                              )}
                            />
                            <span
                              className={
                                idx === 0
                                  ? "font-medium text-primary"
                                  : "text-muted-foreground"
                              }
                            >
                              {item.note}
                            </span>
                            <span className="text-placeholder">
                              {formatDateTimeWIB(item.updated_at)}
                            </span>
                          </li>
                        ))}
                      </ol>
                    );
                  })()}
                </div>
              ) : order.status === "paid" || order.status === "processing" ? (
                <p className="pt-1 text-caption text-muted-foreground">
                  Pesanan sedang disiapkan dan menunggu penjemputan kurir.
                </p>
              ) : null}
            </section>
          ) : null}

          {/* Alamat Pengiriman */}
          <section className="flex flex-col gap-2 border-b border-divider pb-5">
            <h2 className="text-h3 font-medium text-primary">
              Alamat Pengiriman
            </h2>
            <div className="flex flex-col gap-1 text-base">
              <p className="text-primary">
                {order.customer_name} {order.customer_phone}
              </p>
              <p className="text-placeholder">{fullAddressText}</p>
            </div>
          </section>

          {/* Daftar Produk */}
          <section className="flex flex-col gap-2">
            <h2 className="text-h3 font-medium text-primary">Pesanan</h2>

            <div className="flex flex-col divide-y divide-divider border-y border-divider">
              {order.order_items.map((item) => {
                const thumb = item.products?.images?.[0] ?? null;
                const variantText = [item.size, item.color]
                  .filter(Boolean)
                  .join(" • ");

                return (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 py-3"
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
                        <span className="font-medium">x {item.quantity}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Rincian Pesanan */}
          <section className="flex flex-col gap-2 pb-4">
            <h2 className="text-h3 font-medium text-primary">
              Rincian Pesanan
            </h2>

            {breakdownOpen ? (
              <div className="flex flex-col gap-1 text-base font-normal">
                <div className="flex items-center justify-between">
                  <span className="text-placeholder">Subtotal</span>
                  <span className="text-primary">
                    {formatRupiah(order.subtotal)}
                  </span>
                </div>

                {order.discount_amount > 0 ? (
                  <div className="flex items-center justify-between">
                    <span className="text-placeholder">Diskon</span>
                    <span className="text-primary">
                      - {formatRupiah(order.discount_amount)}
                    </span>
                  </div>
                ) : null}

                <div className="flex items-center justify-between">
                  <span className="text-placeholder">Ongkos Kirim</span>
                  <span className="text-primary">
                    {formatRupiah(order.shipping_cost)}
                  </span>
                </div>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setBreakdownOpen((prev) => !prev)}
              className="flex cursor-pointer items-center justify-between pt-2 text-h3 font-medium text-primary"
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
      )}

      {/* Sticky Bottom Bar */}
      {order ? (
        <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-divider bg-card">
          {isPending ? (
            <div className="mx-auto grid max-w-md grid-cols-2 gap-3 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <button
                type="button"
                disabled={!canCancel}
                onClick={() => setCancelOpen(true)}
                className="flex h-11 cursor-pointer items-center justify-center bg-transparent px-4 text-base font-normal text-primary transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Batalkan Pesanan
              </button>

              <Link
                href={`/pesanan/${order.id}/bayar`}
                className="flex h-11 items-center justify-center bg-primary px-4 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
              >
                Bayar Sekarang
              </Link>
            </div>
          ) : isShipped ? (
            <div className="mx-auto grid max-w-md grid-cols-2 gap-3 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {adminWaUrl ? (
                <a
                  href={adminWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 items-center justify-center gap-1.5 border border-accent bg-card px-3 text-base font-normal text-accent transition-colors hover:bg-background"
                >
                  <Headset className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>Hubungi Admin</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    toast.info("Nomor WhatsApp admin belum diatur di toko.")
                  }
                  className="flex h-11 cursor-pointer items-center justify-center gap-1.5 border border-accent bg-card px-3 text-base font-normal text-accent transition-colors hover:bg-background"
                >
                  <Headset className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>Hubungi Admin</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setConfirmReceiveOpen(true)}
                className="flex h-11 cursor-pointer items-center justify-center gap-1.5 bg-primary px-3 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
              >
                <Check className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>Pesanan Diterima</span>
              </button>
            </div>
          ) : isDelivered ? (
            <div className="mx-auto grid max-w-md grid-cols-2 gap-3 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {adminWaUrl ? (
                <a
                  href={adminWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 items-center justify-center gap-1.5 border border-accent bg-card px-3 text-base font-normal text-accent transition-colors hover:bg-background"
                >
                  <Headset className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>Hubungi Admin</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    toast.info("Nomor WhatsApp admin belum diatur di toko.")
                  }
                  className="flex h-11 cursor-pointer items-center justify-center gap-1.5 border border-accent bg-card px-3 text-base font-normal text-accent transition-colors hover:bg-background"
                >
                  <Headset className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>Hubungi Admin</span>
                </button>
              )}

              <Link
                href="/"
                className="flex h-11 items-center justify-center bg-primary px-3 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
              >
                Beli Lagi
              </Link>
            </div>
          ) : (
            <div className="mx-auto max-w-md p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {adminWaUrl ? (
                <a
                  href={adminWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 w-full items-center justify-center gap-2 border border-accent bg-card px-4 text-base font-normal text-accent transition-colors hover:bg-background"
                >
                  <Headset className="h-4 w-4" strokeWidth={1.5} />
                  <span>Hubungi Admin</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    toast.info("Nomor WhatsApp admin belum diatur di toko.")
                  }
                  className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 border border-accent bg-card px-4 text-base font-normal text-accent transition-colors hover:bg-background"
                >
                  <Headset className="h-4 w-4" strokeWidth={1.5} />
                  <span>Hubungi Admin</span>
                </button>
              )}
            </div>
          )}
        </div>
      ) : null}

      {/* Konfirmasi Pesanan Diterima */}
      <Dialog open={confirmReceiveOpen} onOpenChange={setConfirmReceiveOpen}>
        <DialogContent className="max-w-sm rounded-none border-border bg-card p-5 text-foreground">
          <DialogHeader>
            <DialogTitle className="font-serif text-h1 font-normal text-foreground">
              Pesanan Diterima?
            </DialogTitle>
          </DialogHeader>
          <p className="text-base text-muted-foreground">
            Pastikan paket sudah diterima dengan baik dan sesuai pesanan Anda.
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              disabled={isConfirmingReceive}
              onClick={() => setConfirmReceiveOpen(false)}
              className="flex h-10 cursor-pointer items-center justify-center border border-border bg-card text-base text-primary transition-colors hover:bg-secondary disabled:opacity-60"
            >
              Belum
            </button>
            <button
              type="button"
              disabled={isConfirmingReceive}
              onClick={() => void handleConfirmReceived()}
              className="flex h-10 cursor-pointer items-center justify-center gap-2 bg-primary text-base text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isConfirmingReceive ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Ya, Diterima"
              )}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Konfirmasi Batal */}
      {order ? (
        <CancelOrderDialog
          open={cancelOpen}
          onOpenChange={setCancelOpen}
          orderId={order.id}
          onCancelled={() => {
            setOrder((prev) => (prev ? { ...prev, status: "cancelled" } : prev));
          }}
        />
      ) : null}
    </div>
  );
}

function DetailPesananFallback() {
  return (
    <div className="mx-auto min-h-dvh max-w-md bg-card pb-[calc(7.5rem+env(safe-area-inset-bottom))] text-foreground">
      <Header variant="subpage" title="Detail Pesanan" backHref="/pesanan" />
      <div className="flex flex-col gap-4 p-4">
        <div className="h-16 w-full animate-pulse bg-muted" />
        <div className="h-24 w-full animate-pulse bg-muted" />
        <div className="h-24 w-full animate-pulse bg-muted" />
        <div className="h-28 w-full animate-pulse bg-muted" />
      </div>
    </div>
  );
}

export default function DetailPesananPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<DetailPesananFallback />}>
      <DetailPesananContent params={params} />
    </Suspense>
  );
}
