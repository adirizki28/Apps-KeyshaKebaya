import type { OrderStatus } from "@/types/database";

export type CustomerSegment = "member" | "new";
export type CustomerPeriodFilter = "all" | "this_week" | "this_month" | "last_3_months";

export interface CustomerSummary {
  id: string;
  full_name: string;
  phone: string | null;
  created_at: string;
  segment: CustomerSegment;
  total_orders: number;
  total_spent: number;
  last_order_at: string | null;
}

export interface CustomerOrderItemSummary {
  id: string;
  order_number: string;
  status: OrderStatus;
  total_amount: number;
  product_count: number;
  created_at: string;
}

export interface CustomerProfileDetail {
  id: string;
  full_name: string;
  phone: string | null;
  address: string | null;
  created_at: string;
  segment: CustomerSegment;
  orders: CustomerOrderItemSummary[];
}

export const NON_REVENUE_ORDER_STATUSES: ReadonlySet<string> = new Set([
  "cancelled",
  "expired",
  "refunded",
]);

export function isCountableOrderStatus(status: string): boolean {
  return !NON_REVENUE_ORDER_STATUSES.has(status.toLowerCase());
}

export function getCustomerSegment(countableOrderCount: number): CustomerSegment {
  return countableOrderCount >= 2 ? "member" : "new";
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatFullAddress(row: {
  full_address?: string | null;
  village?: string | null;
  district?: string | null;
  city?: string | null;
  province?: string | null;
  postal_code?: string | null;
}): string | null {
  const parts: string[] = [];

  if (row.full_address?.trim()) parts.push(row.full_address.trim());
  if (row.village?.trim()) parts.push(`Desa/Kel. ${row.village.trim()}`);
  if (row.district?.trim()) parts.push(`Kec. ${row.district.trim()}`);
  if (row.city?.trim()) parts.push(row.city.trim());
  if (row.province?.trim()) parts.push(row.province.trim());
  if (row.postal_code?.trim()) parts.push(row.postal_code.trim());

  return parts.length > 0 ? parts.join(", ") : null;
}

const SHORT_MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export function formatOrderDateShort(isoString: string | null): string {
  if (!isoString) return "-";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";

  const formatter = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "numeric",
    year: "numeric",
  });
  const parts = formatter.formatToParts(date);
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  const monthIdx = Number(parts.find((p) => p.type === "month")?.value ?? "1") - 1;
  const year = parts.find((p) => p.type === "year")?.value ?? "";

  return `${day} ${SHORT_MONTHS_ID[monthIdx] ?? ""} ${year}`;
}

export function formatOrderDateTimeCompact(isoString: string): string {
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
  return `${get("day")}-${get("month")}-${get("year")} ${get("hour")}:${get("minute")}`;
}

export function isOrderInPeriod(
  isoString: string,
  period: CustomerPeriodFilter,
  nowMs: number
): boolean {
  if (period === "all") return true;
  const orderTime = new Date(isoString).getTime();
  if (Number.isNaN(orderTime)) return false;

  const dayMs = 24 * 60 * 60 * 1000;
  if (period === "this_week") {
    return nowMs - orderTime <= 7 * dayMs;
  }
  if (period === "this_month") {
    const now = new Date(nowMs);
    const orderDate = new Date(orderTime);
    return (
      orderDate.getFullYear() === now.getFullYear() &&
      orderDate.getMonth() === now.getMonth()
    );
  }
  if (period === "last_3_months") {
    return nowMs - orderTime <= 90 * dayMs;
  }
  return true;
}

export const PERIOD_OPTIONS: Array<{
  key: CustomerPeriodFilter;
  label: string;
}> = [
  { key: "this_week", label: "Minggu Ini" },
  { key: "this_month", label: "Bulan Ini" },
  { key: "last_3_months", label: "3 Bulan Terakhir" },
  { key: "all", label: "Semua Waktu" },
];
