"use client";

import { Suspense, use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  History,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { CancelOrderDialog } from "@/components/storefront/CancelOrderDialog";
import { Header } from "@/components/storefront/Header";
import { PAYMENT_METHOD_LABELS } from "@/components/storefront/CheckoutPayment";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCountdown, formatDateTimeWIB } from "@/lib/order-utils";
import { formatRupiah } from "@/lib/utils";
import type { Order, OrderStatus } from "@/types/database";

const QRIS_STEPS = [
  "Simpan atau screenshot kode QR yang ditampilkan pada halaman ini.",
  "Scan kode QR dengan aplikasi m-banking, dompet elektronik, atau aplikasi pembayaran lain.",
  "Pastikan rincian pembayaran telah sesuai, lalu lanjutkan pembayaran.",
  "Transaksi akan secara otomatis terbayar dan diperbarui setelah pembayaran berhasil.",
  "Simpan bukti pembayaran untuk verifikasi lebih lanjut jika diperlukan.",
  "Pembayaran tidak dapat diproses jika menggunakan metode pembayaran yang tidak didukung.",
];

const TRANSFER_STEPS = [
  "Salin Nomor Virtual Account yang tertera pada halaman pembayaran.",
  "Buka aplikasi m-banking, dompet elektronik, atau kanal pembayaran yang mendukung transfer VA.",
  "Pastikan rincian pembayaran telah sesuai, lalu lanjutkan pembayaran.",
  "Transaksi akan secara otomatis terbayar dan diperbarui setelah pembayaran berhasil.",
  "Simpan bukti pembayaran untuk verifikasi lebih lanjut jika diperlukan.",
  "Pembayaran tidak dapat diproses jika menggunakan metode pembayaran yang tidak didukung.",
];

const QR_PROVIDERS = [
  "SeaBank",
  "DANA",
  "GoPay",
  "BCA",
  "ShopeePay",
  "BRI",
  "Mandiri",
];

const TRANSFER_PROVIDERS = ["SeaBank", "BCA", "BRI", "Mandiri"];

function getExpiresAtIso(order: Order): string {
  if (order.expires_at) return order.expires_at;
  const created = new Date(order.created_at).getTime();
  return new Date(created + 24 * 60 * 60 * 1000).toISOString();
}

function BayarPesananContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [order, setOrder] = useState<Order | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadOrder = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/orders/${id}`, {
        cache: "no-store",
      });

      if (res.status === 401) {
        router.replace(`/login?next=/pesanan/${id}/bayar`);
        return;
      }

      const payload = (await res.json()) as {
        order?: Order;
        error?: string;
      };

      if (!res.ok || !payload.order) {
        const message = payload.error ?? "Gagal memuat data pesanan.";
        console.error("[BayarPesananPage] Load order failed:", message);
        setLoadError(message);
        setOrder(null);
        return;
      }

      setOrder(payload.order);
    } catch (err) {
      console.error("[BayarPesananPage] Network/unexpected error:", err);
      setLoadError("Gagal terhubung ke server untuk memuat pesanan.");
      setOrder(null);
    } finally {
      setIsLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    if (!order || order.status !== "pending") return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [order]);

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} berhasil disalin.`);
    } catch {
      toast.error(`Gagal menyalin ${label.toLowerCase()}.`);
    }
  };

  const handleSaveQr = async () => {
    if (!order?.qr_url) return;
    try {
      const response = await fetch(order.qr_url);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `QRIS-${order.order_number}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Kode QR berhasil disimpan.");
    } catch {
      window.open(order.qr_url, "_blank", "noopener,noreferrer");
    }
  };

  const checkPaymentStatus = useCallback(
    async (silent = false) => {
      if (!order) return;
      if (!silent) setIsChecking(true);
      try {
        const res = await fetch(`/api/orders/${order.id}/status`, {
          cache: "no-store",
        });
        const data = (await res.json()) as {
          status?: OrderStatus;
          synced?: boolean;
          error?: string;
        };

        if (!res.ok) {
          if (!silent) {
            toast.error(data.error ?? "Gagal mengecek status pembayaran.");
          }
          return;
        }

        if (data.status) {
          setOrder((prev) => (prev ? { ...prev, status: data.status! } : prev));
          if (
            data.status === "paid" ||
            data.status === "processing" ||
            data.status === "shipped" ||
            data.status === "delivered"
          ) {
            setShowSuccessModal(true);
          } else if (data.status === "cancelled" || data.status === "expired") {
            if (!silent) {
              toast.error("Pembayaran dibatalkan atau telah kedaluwarsa.");
            }
          } else if (!silent) {
            toast.info("Pembayaran masih menunggu konfirmasi.");
          }
        }
      } catch {
        if (!silent) {
          toast.error("Tidak dapat terhubung ke server.");
        }
      } finally {
        if (!silent) setIsChecking(false);
      }
    },
    [order]
  );

  const handleCheckStatus = async () => {
    if (isChecking) return;
    await checkPaymentStatus(false);
  };

  // Auto-polling tiap 5 detik + cek ulang saat tab/aplikasi kembali aktif
  useEffect(() => {
    if (!order || order.status !== "pending") return;

    const interval = window.setInterval(() => {
      void checkPaymentStatus(true);
    }, 5000);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void checkPaymentStatus(true);
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [order, checkPaymentStatus]);

  // Auto-redirect ke halaman berhasil setelah pop-up tampil ±1.8 detik
  useEffect(() => {
    if (!showSuccessModal || !order) return;
    const timeout = window.setTimeout(() => {
      router.replace(`/pesanan/${order.id}/berhasil`);
    }, 1800);
    return () => window.clearTimeout(timeout);
  }, [showSuccessModal, order, router]);

  const isPending = order?.status === "pending";
  const isPaid =
    order?.status === "paid" ||
    order?.status === "processing" ||
    order?.status === "shipped" ||
    order?.status === "delivered";
  const isCancelled =
    order?.status === "cancelled" || order?.status === "expired";

  const isQris =
    order?.payment_method?.toLowerCase() === "qris" || Boolean(order?.qr_url);
  const paymentMethodLabel = order?.payment_method
    ? (PAYMENT_METHOD_LABELS[order.payment_method] ?? order.payment_method)
    : "Midtrans";
  const isMandiri =
    order?.payment_method?.toLowerCase() === "mandiri_va" ||
    Boolean(order?.va_number?.includes(":"));
  const mandiriParts =
    isMandiri && order?.va_number?.includes(":")
      ? order.va_number.split(":")
      : null;
  const countdown =
    order && isPending
      ? formatCountdown(getExpiresAtIso(order), nowMs)
      : null;

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-card pb-[calc(7.5rem+env(safe-area-inset-bottom))] text-foreground">
      <Header variant="subpage" title="Pembayaran" />

      {isLoading ? (
        <div className="flex flex-col gap-4 p-4">
          <div className="h-11 w-full animate-pulse bg-muted" />
          <div className="h-24 w-full animate-pulse bg-muted" />
          <div className="mx-auto size-56 animate-pulse bg-muted" />
          <div className="h-11 w-full animate-pulse bg-muted" />
        </div>
      ) : !order ? (
        <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
          <p className="text-h3 font-medium text-foreground">
            Pesanan tidak ditemukan
          </p>
          {loadError ? (
            <p className="bg-status-action-bg px-3 py-2 text-base text-status-action-text">
              {loadError}
            </p>
          ) : null}
          <Link
            href="/pesanan"
            className="flex h-10 items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground"
          >
            Kembali ke Pesanan Saya
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-5 px-4 py-4">
          {/* Status Banner */}
          {isPaid ? (
            <div className="flex items-center gap-2.5 bg-status-success-bg px-4 py-3 text-status-success-text">
              <CheckCircle2 className="h-5 w-5 shrink-0" strokeWidth={1.75} />
              <span className="text-h3 font-normal">
                Pembayaran Berhasil — Pesanan #{order.order_number}
              </span>
            </div>
          ) : isCancelled ? (
            <div className="flex items-center gap-2.5 bg-status-action-bg px-4 py-3 text-status-action-text">
              <XCircle className="h-5 w-5 shrink-0" strokeWidth={1.75} />
              <span className="text-h3 font-normal">
                Pembayaran Dibatalkan — Pesanan #{order.order_number}
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 bg-accent px-4 py-3 text-primary-foreground">
              <div className="flex items-center gap-2.5">
                <History className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                <span className="text-h3 font-normal">Menunggu Pembayaran</span>
              </div>
              <button
                type="button"
                disabled={isChecking}
                onClick={() => void handleCheckStatus()}
                aria-label="Cek status pembayaran"
                className="flex h-8 shrink-0 cursor-pointer items-center gap-1 border border-primary-foreground/30 bg-primary-foreground/10 px-2.5 text-caption font-medium text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-60"
              >
                {isChecking ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span>{isChecking ? "Cek..." : "Refresh"}</span>
              </button>
            </div>
          )}

          {/* Ringkasan Metode, Total & Countdown */}
          <div className="flex flex-col gap-3 text-base">
            <div className="flex items-center justify-between">
              <span className="text-primary">Metode Pembayaran</span>
              <span className="font-semibold text-accent">
                {paymentMethodLabel}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-primary">Total Pembayaran</span>
              <span className="font-semibold text-accent">
                {formatRupiah(order.total_amount)}
              </span>
            </div>

            {isPending && countdown ? (
              <div className="flex items-start justify-between">
                <span className="text-primary">Bayar Dalam</span>
                <div className="flex flex-col items-end gap-0.5">
                  <span className="font-semibold text-status-action-text">
                    {countdown}
                  </span>
                  <span className="text-caption text-placeholder">
                    Jatuh tempo {formatDateTimeWIB(getExpiresAtIso(order))}
                  </span>
                </div>
              </div>
            ) : null}
          </div>

          {/* Konten Utama QRIS / Virtual Account */}
          {isPending ? (
            <>
              {isQris ? (
                <div className="flex flex-col items-center gap-4 pt-2">
                  {order.qr_url ? (
                    <>
                      <img
                        src={order.qr_url}
                        alt={`QRIS untuk pesanan ${order.order_number}`}
                        className="size-60 object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveQr()}
                        className="cursor-pointer bg-accent px-6 py-2.5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
                      >
                        Simpan Kode QR
                      </button>
                    </>
                  ) : (
                    <p className="py-6 text-center text-base text-muted-foreground">
                      Kode QR sedang disiapkan. Silakan klik &ldquo;Cek Status
                      Pembayaran&rdquo; beberapa saat lagi.
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 py-4 text-center">
                  <span className="text-h3 font-semibold text-primary">
                    {paymentMethodLabel}
                  </span>

                  {mandiriParts ? (
                    <div className="flex w-full flex-col gap-3 pt-1">
                      <div className="flex items-center justify-between border border-divider bg-background p-3 text-left">
                        <div className="flex flex-col">
                          <span className="text-caption text-muted-foreground">
                            Kode Perusahaan (Biller Code)
                          </span>
                          <span className="font-mono text-h2 font-medium tracking-wider text-primary">
                            {mandiriParts[0]}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(mandiriParts[0], "Kode Perusahaan")
                          }
                          aria-label="Salin Kode Perusahaan"
                          className="flex shrink-0 cursor-pointer items-center gap-1 border border-accent bg-card px-2.5 py-1.5 text-caption font-medium text-accent transition-opacity hover:opacity-80"
                        >
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Salin</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between border border-divider bg-background p-3 text-left">
                        <div className="flex flex-col">
                          <span className="text-caption text-muted-foreground">
                            Kode Pembayaran (Bill Key)
                          </span>
                          <span className="font-mono text-h2 font-medium tracking-wider text-primary">
                            {mandiriParts[1]}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(mandiriParts[1], "Kode Pembayaran")
                          }
                          aria-label="Salin Kode Pembayaran"
                          className="flex shrink-0 cursor-pointer items-center gap-1 border border-accent bg-card px-2.5 py-1.5 text-caption font-medium text-accent transition-opacity hover:opacity-80"
                        >
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Salin</span>
                        </button>
                      </div>
                    </div>
                  ) : order.va_number ? (
                    <>
                      <span className="text-base text-muted-foreground">
                        Virtual Account
                      </span>
                      <div className="flex items-center justify-center gap-3 pt-1">
                        <span className="font-mono text-display font-medium tracking-wide text-primary">
                          {order.va_number}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(
                              order.va_number!,
                              "Nomor Virtual Account"
                            )
                          }
                          aria-label="Salin nomor Virtual Account"
                          className="cursor-pointer p-1 text-primary transition-opacity hover:opacity-70"
                        >
                          <Copy className="h-5 w-5" strokeWidth={1.75} />
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="pt-2 text-base text-muted-foreground">
                      Nomor Virtual Account sedang disiapkan.
                    </p>
                  )}
                </div>
              )}

              {/* Daftar Kanal Pembayaran */}
              <div className="flex flex-col gap-3 border-b border-divider pb-5">
                <p className="text-h3 font-medium text-primary">
                  {isQris
                    ? "Menerima Berbagai Pembayaran QR"
                    : "Menerima Berbagai Pembayaran Transfer Lain"}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {(isQris ? QR_PROVIDERS : TRANSFER_PROVIDERS).map(
                    (provider) => (
                      <span
                        key={provider}
                        className="border border-divider bg-background px-2.5 py-1 text-caption font-medium text-secondary-foreground"
                      >
                        {provider}
                      </span>
                    )
                  )}
                </div>
              </div>

              {/* Petunjuk Pembayaran */}
              <div className="flex flex-col gap-3">
                <h2 className="text-h3 font-medium text-primary">
                  {isQris
                    ? "Petunjuk Pembayaran QRIS"
                    : "Petunjuk Pembayaran Transfer"}
                </h2>
                <ol className="flex flex-col gap-3">
                  {(isQris ? QRIS_STEPS : TRANSFER_STEPS).map((step, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3 text-base text-placeholder"
                    >
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center bg-placeholder text-caption font-medium text-primary-foreground">
                        {index + 1}
                      </span>
                      <span className="leading-snug">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Sticky Bottom Bar */}
      {order ? (
        <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-divider bg-card">
          <div
            className={
              isPending
                ? "mx-auto grid max-w-md grid-cols-2 gap-3 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
                : "mx-auto max-w-md p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
            }
          >
            {isPending ? (
              <button
                type="button"
                onClick={() => setCancelOpen(true)}
                className="flex h-11 cursor-pointer items-center justify-center border border-status-action-text/30 bg-card px-3 text-base font-normal whitespace-nowrap text-status-action-text transition-colors hover:bg-status-action-bg"
              >
                Batalkan Pesanan
              </button>
            ) : null}

            <Link
              href={`/pesanan/${order.id}`}
              className="flex h-11 items-center justify-center bg-primary px-3 text-base font-normal whitespace-nowrap text-primary-foreground transition-opacity hover:opacity-90"
            >
              Lihat Detail Pesanan
            </Link>
          </div>
        </div>
      ) : null}

      {/* Modal Konfirmasi Pembatalan + Pilihan Alasan */}
      {order ? (
        <CancelOrderDialog
          open={cancelOpen}
          onOpenChange={setCancelOpen}
          orderId={order.id}
          onCancelled={() => {
            setOrder((prev) => (prev ? { ...prev, status: "cancelled" } : prev));
            router.replace(`/pesanan/${order.id}`);
          }}
        />
      ) : null}

      {/* Pop-up Pembayaran Berhasil */}
      <Dialog
        open={showSuccessModal}
        onOpenChange={(open) => {
          setShowSuccessModal(open);
          if (!open && order) {
            router.replace(`/pesanan/${order.id}/berhasil`);
          }
        }}
      >
        <DialogContent className="max-w-xs rounded-none border-border bg-card p-6 text-center text-foreground">
          <DialogHeader className="items-center">
            <div className="mb-2 flex size-14 items-center justify-center bg-status-success-bg text-status-success-text">
              <CheckCircle2 className="h-8 w-8" strokeWidth={1.75} />
            </div>
            <DialogTitle className="font-serif text-h1 font-normal text-foreground">
              Pembayaran Berhasil
            </DialogTitle>
          </DialogHeader>

          {order ? (
            <div className="flex flex-col gap-2 pt-2 text-base">
              <p className="text-muted-foreground">
                Terima kasih! Pesananmu sedang kami siapkan.
              </p>
              <div className="flex flex-col gap-1 border-t border-divider pt-3 text-caption">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">No. Pesanan</span>
                  <span className="font-medium text-primary">
                    {order.order_number}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Total</span>
                  <span className="font-semibold text-primary">
                    {formatRupiah(order.total_amount)}
                  </span>
                </div>
              </div>
              <p className="pt-1 text-caption text-placeholder">
                Mengalihkan ke ringkasan pesanan...
              </p>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BayarPesananFallback() {
  return (
    <div className="mx-auto min-h-dvh max-w-md bg-card text-foreground">
      <Header variant="subpage" title="Pembayaran" backHref="/pesanan" />
      <div className="flex flex-col gap-4 p-4">
        <div className="h-11 w-full animate-pulse bg-muted" />
        <div className="h-24 w-full animate-pulse bg-muted" />
        <div className="mx-auto size-56 animate-pulse bg-muted" />
        <div className="h-11 w-full animate-pulse bg-muted" />
      </div>
    </div>
  );
}

export default function BayarPesananPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<BayarPesananFallback />}>
      <BayarPesananContent params={params} />
    </Suspense>
  );
}
