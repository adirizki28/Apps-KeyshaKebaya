"use client";

import { Suspense, use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/storefront/Header";
import {
  formatCountdown,
  formatDateTimeWIB,
} from "@/lib/order-utils";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/utils";
import type { Order, OrderStatus } from "@/types/database";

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
  const [isLoading, setIsLoading] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadOrder = useCallback(async () => {
    setIsLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace(`/login?next=/pesanan/${id}/bayar`);
        return;
      }

      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("id", id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (error || !data) {
        setOrder(null);
      } else {
        setOrder(data as Order);
      }
    } catch {
      toast.error("Gagal memuat halaman pembayaran.");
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

  const handleCheckStatus = async () => {
    if (!order || isChecking) return;
    setIsChecking(true);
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
        toast.error(data.error ?? "Gagal mengecek status pembayaran.");
        return;
      }

      if (data.status) {
        setOrder((prev) => (prev ? { ...prev, status: data.status! } : prev));
        if (data.status === "paid" || data.status === "processing") {
          toast.success("Pembayaran telah diterima! Pesanan sedang dikemas.");
        } else if (data.status === "cancelled" || data.status === "expired") {
          toast.error("Pembayaran dibatalkan atau telah kedaluwarsa.");
        } else {
          toast.info("Pembayaran masih menunggu konfirmasi.");
        }
      }
    } catch {
      toast.error("Tidak dapat terhubung ke server.");
    } finally {
      setIsChecking(false);
    }
  };

  const isPending = order?.status === "pending";
  const isPaid =
    order?.status === "paid" ||
    order?.status === "processing" ||
    order?.status === "shipped" ||
    order?.status === "delivered";
  const isCancelled =
    order?.status === "cancelled" || order?.status === "expired";

  const countdown =
    order && isPending
      ? formatCountdown(getExpiresAtIso(order), nowMs)
      : null;

  return (
    <div className="mx-auto min-h-screen max-w-md bg-card text-foreground">
      <Header
        variant="subpage"
        title="Pembayaran"
        backHref={`/pesanan/${id}`}
      />

      {isLoading ? (
        <div className="flex flex-col gap-4 p-4">
          <div className="h-24 w-full animate-pulse bg-muted" />
          <div className="h-64 w-full animate-pulse bg-muted" />
          <div className="h-11 w-full animate-pulse bg-muted" />
        </div>
      ) : !order ? (
        <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
          <p className="text-h3 font-medium text-foreground">
            Pesanan tidak ditemukan
          </p>
          <Link
            href="/pesanan"
            className="flex h-10 items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground"
          >
            Kembali ke Pesanan Saya
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-5 px-4 py-5">
          {/* Status Header */}
          {isPaid ? (
            <div className="flex flex-col items-center gap-2 bg-status-success-bg p-5 text-center text-status-success-text">
              <CheckCircle2 className="h-8 w-8" strokeWidth={1.5} />
              <p className="text-h3 font-medium">Pembayaran Berhasil</p>
              <p className="text-base">
                Pesanan #{order.order_number} sedang kami siapkan.
              </p>
            </div>
          ) : isCancelled ? (
            <div className="flex flex-col items-center gap-2 bg-status-action-bg p-5 text-center text-status-action-text">
              <XCircle className="h-8 w-8" strokeWidth={1.5} />
              <p className="text-h3 font-medium">Pembayaran Dibatalkan</p>
              <p className="text-base">
                Pesanan #{order.order_number} tidak dapat dibayar lagi.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2 border border-divider bg-background p-4">
              <div className="flex items-center justify-between text-base">
                <span className="text-muted-foreground">No. Pesanan</span>
                <span className="font-medium text-primary">
                  {order.order_number}
                </span>
              </div>
              <div className="flex items-center justify-between text-base">
                <span className="text-muted-foreground">Total Pembayaran</span>
                <span className="text-h2 font-medium text-primary">
                  {formatRupiah(order.total_amount)}
                </span>
              </div>
              {countdown ? (
                <div className="flex items-center justify-between border-t border-divider pt-2 text-base">
                  <span className="text-muted-foreground">Bayar Dalam</span>
                  <span className="font-medium text-status-action-text">
                    {countdown}
                  </span>
                </div>
              ) : null}
              <p className="text-caption text-placeholder">
                Batas bayar: {formatDateTimeWIB(getExpiresAtIso(order))}
              </p>
            </div>
          )}

          {/* Instruksi QRIS atau VA */}
          {isPending ? (
            <div className="flex flex-col gap-4 border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-h3 font-medium text-primary">
                  {order.payment_method === "QRIS"
                    ? "Scan QRIS"
                    : "Transfer Virtual Account"}
                </span>
                <span className="bg-secondary px-2 py-1 text-label font-semibold text-secondary-foreground">
                  {order.payment_method ?? "Midtrans"}
                </span>
              </div>

              {order.qr_url ? (
                <div className="flex flex-col items-center gap-3 py-2">
                  <div className="border border-divider bg-card p-2">
                    <img
                      src={order.qr_url}
                      alt={`QRIS untuk pesanan ${order.order_number}`}
                      className="size-56 object-contain"
                    />
                  </div>
                  <p className="text-center text-caption text-muted-foreground">
                    Scan kode QR menggunakan aplikasi mobile banking atau
                    e-wallet yang mendukung QRIS.
                  </p>
                </div>
              ) : null}

              {order.va_number ? (
                <div className="flex flex-col gap-2">
                  <span className="text-caption text-muted-foreground">
                    Nomor Virtual Account
                  </span>
                  <div className="flex items-center justify-between gap-2 border border-divider bg-background p-3">
                    <span className="font-mono text-h2 font-medium tracking-wider text-primary">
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
                      className="flex shrink-0 cursor-pointer items-center gap-1 border border-accent bg-card px-3 py-1.5 text-caption font-medium text-accent transition-colors hover:bg-secondary"
                    >
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Salin</span>
                    </button>
                  </div>
                </div>
              ) : null}

              {!order.qr_url && !order.va_number ? (
                <p className="text-base text-muted-foreground">
                  Detail instruksi pembayaran sedang disiapkan. Silakan klik
                  &ldquo;Cek Status Pembayaran&rdquo; atau hubungi admin jika
                  belum muncul.
                </p>
              ) : null}
            </div>
          ) : null}

          {/* Aksi */}
          <div className="flex flex-col gap-2 pt-2">
            {isPending ? (
              <button
                type="button"
                disabled={isChecking}
                onClick={() => void handleCheckStatus()}
                className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {isChecking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
                )}
                <span>
                  {isChecking
                    ? "Mengecek Status..."
                    : "Cek Status Pembayaran"}
                </span>
              </button>
            ) : null}

            <Link
              href={`/pesanan/${order.id}`}
              className="flex h-11 w-full items-center justify-center border border-border bg-card px-5 text-base font-normal text-primary transition-colors hover:bg-secondary"
            >
              Lihat Detail Pesanan
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function BayarPesananFallback() {
  return (
    <div className="mx-auto min-h-screen max-w-md bg-card text-foreground">
      <Header variant="subpage" title="Pembayaran" backHref="/pesanan" />
      <div className="flex flex-col gap-4 p-4">
        <div className="h-24 w-full animate-pulse bg-muted" />
        <div className="h-64 w-full animate-pulse bg-muted" />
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
