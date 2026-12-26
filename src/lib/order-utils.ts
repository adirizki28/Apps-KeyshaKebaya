import type { OrderStatus } from "@/types/database";

export interface OrderStatusMeta {
  label: string;
  bannerTitle: string;
  badgeClass: string;
  bannerClass: string;
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  pending: {
    label: "Belum Bayar",
    bannerTitle: "Menunggu Pembayaran",
    badgeClass: "bg-status-warning-bg text-status-warning-text",
    bannerClass: "bg-status-warning-bg text-status-warning-text",
  },
  paid: {
    label: "Dikemas",
    bannerTitle: "Pesanan Sedang Disiapkan",
    badgeClass: "bg-accent/25 text-primary",
    bannerClass: "bg-accent text-primary-foreground",
  },
  processing: {
    label: "Dikemas",
    bannerTitle: "Pesanan Sedang Disiapkan",
    badgeClass: "bg-accent/25 text-primary",
    bannerClass: "bg-accent text-primary-foreground",
  },
  shipped: {
    label: "Dikirim",
    bannerTitle: "Pesanan Sedang Dikirim",
    badgeClass: "bg-status-info-bg text-status-info-text",
    bannerClass: "bg-status-info-bg text-status-info-text",
  },
  delivered: {
    label: "Selesai",
    bannerTitle: "Pesanan Selesai",
    badgeClass: "bg-status-success-bg text-status-success-text",
    bannerClass: "bg-status-success-bg text-status-success-text",
  },
  cancelled: {
    label: "Dibatalkan",
    bannerTitle: "Pesanan Dibatalkan",
    badgeClass: "bg-status-action-bg text-status-action-text",
    bannerClass: "bg-status-action-bg text-status-action-text",
  },
  expired: {
    label: "Dibatalkan",
    bannerTitle: "Pembayaran Kedaluwarsa",
    badgeClass: "bg-status-action-bg text-status-action-text",
    bannerClass: "bg-status-action-bg text-status-action-text",
  },
  refunded: {
    label: "Dibatalkan",
    bannerTitle: "Dana Dikembalikan",
    badgeClass: "bg-status-default-bg text-status-default-text",
    bannerClass: "bg-status-default-bg text-status-default-text",
  },
};

export function getOrderStatusMeta(status: OrderStatus): OrderStatusMeta {
  return ORDER_STATUS_META[status] ?? ORDER_STATUS_META.pending;
}

export function formatDateTimeWIB(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  const formatter = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")}-${get("month")}-${get("year")} ${get("hour")}:${get("minute")} WIB`;
}

export function formatCountdown(expiresAtIso: string, nowMs: number): string | null {
  const targetMs = new Date(expiresAtIso).getTime();
  if (Number.isNaN(targetMs)) return null;

  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const hours = String(Math.floor(diffSec / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((diffSec % 3600) / 60)).padStart(2, "0");
  const seconds = String(diffSec % 60).padStart(2, "0");

  return `${hours} : ${minutes} : ${seconds}`;
}

export function buildWhatsAppUrl(
  rawNumber: string | null | undefined,
  message?: string
): string | null {
  if (!rawNumber) return null;
  const digits = rawNumber.replace(/\D/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  const base = `https://wa.me/${normalized}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

const COURIER_LABELS: Record<string, string> = {
  jnt: "J&T Express",
  jne: "JNE",
  sicepat: "SiCepat",
  anteraja: "AnterAja",
  pos: "POS Indonesia",
  tiki: "TIKI",
  grab: "GrabExpress",
  gojek: "GoSend",
};

const SERVICE_LABELS: Record<string, string> = {
  ez: "EZ",
  reg: "Reguler",
  yes: "YES",
  oke: "OKE",
  jtr: "Trucking (JTR)",
  best: "BEST",
  halu: "HALU",
  gokil: "GOKIL",
  ctc: "CTC",
  ctcyes: "CTC YES",
};

export function formatCourierLabel(
  courier: string | null | undefined,
  service?: string | null
): { courierLabel: string; serviceLabel: string } {
  const cKey = (courier ?? "").trim().toLowerCase();
  const sKey = (service ?? "").trim().toLowerCase();

  const courierLabel = COURIER_LABELS[cKey] ?? (courier ?? "").trim();
  const serviceLabel =
    SERVICE_LABELS[sKey] ??
    (service ? service.trim().replace(/\b\w/g, (ch) => ch.toUpperCase()) : "");

  return { courierLabel, serviceLabel };
}
