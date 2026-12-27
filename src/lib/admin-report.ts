import type { OrderStatus } from "@/types/database";

export type ReportPeriodKey = "today" | "7d" | "30d" | "this_month" | "custom";

export interface ReportOrderItem {
  id: string;
  product_id: string | null;
  product_name: string;
  product_image: string | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface ReportOrder {
  id: string;
  order_number: string;
  customer_name: string;
  status: OrderStatus;
  voucher_code: string | null;
  subtotal: number;
  discount_amount: number;
  shipping_cost: number;
  total_amount: number;
  created_at: string;
  items: ReportOrderItem[];
}

export interface ReportMetrics {
  grossSales: number;
  totalDiscount: number;
  netSales: number;
  totalShipping: number;
  grossCollected: number;
  totalOrders: number;
  aov: number;
}

export interface DailyRevenuePoint {
  dateKey: string; // YYYY-MM-DD (WIB)
  label: string; // DD/MM
  netSales: number;
  orderCount: number;
}

export interface TopProductEntry {
  key: string;
  name: string;
  image: string | null;
  quantitySold: number;
  revenue: number;
}

export const VALID_REPORT_STATUSES: ReadonlySet<string> = new Set([
  "paid",
  "processing",
  "shipped",
  "delivered",
]);

export function isValidReportOrder(status: string): boolean {
  return VALID_REPORT_STATUSES.has(status.toLowerCase());
}

export function getWibDateKey(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return "";

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date); // YYYY-MM-DD
}

export function getShortDayMonthLabel(dateKey: string): string {
  const parts = dateKey.split("-");
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}`;
}

export function formatReportDateTime(isoString: string): string {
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

export function getPeriodBounds(
  period: ReportPeriodKey,
  nowMs: number,
  customStart: string,
  customEnd: string
): { startKey: string; endKey: string } {
  const todayKey = getWibDateKey(new Date(nowMs));
  const dayMs = 24 * 60 * 60 * 1000;

  if (period === "today") {
    return { startKey: todayKey, endKey: todayKey };
  }

  if (period === "7d") {
    const startKey = getWibDateKey(new Date(nowMs - 6 * dayMs));
    return { startKey, endKey: todayKey };
  }

  if (period === "30d") {
    const startKey = getWibDateKey(new Date(nowMs - 29 * dayMs));
    return { startKey, endKey: todayKey };
  }

  if (period === "this_month") {
    const [year, month] = todayKey.split("-");
    return { startKey: `${year}-${month}-01`, endKey: todayKey };
  }

  // custom
  const startKey = customStart || todayKey;
  const endKey = customEnd || todayKey;
  return startKey <= endKey
    ? { startKey, endKey }
    : { startKey: endKey, endKey: startKey };
}

export function filterOrdersByPeriod(
  orders: ReportOrder[],
  startKey: string,
  endKey: string
): ReportOrder[] {
  return orders.filter((order) => {
    if (!isValidReportOrder(order.status)) return false;
    const orderKey = getWibDateKey(order.created_at);
    if (!orderKey) return false;
    return orderKey >= startKey && orderKey <= endKey;
  });
}

export function computeReportMetrics(orders: ReportOrder[]): ReportMetrics {
  let grossSales = 0;
  let totalDiscount = 0;
  let netSales = 0;
  let totalShipping = 0;
  let grossCollected = 0;

  for (const order of orders) {
    const sub = Number(order.subtotal ?? 0);
    const disc = Number(order.discount_amount ?? 0);
    const ship = Number(order.shipping_cost ?? 0);
    const total = Number(order.total_amount ?? 0);

    grossSales += sub;
    totalDiscount += disc;
    netSales += sub - disc;
    totalShipping += ship;
    grossCollected += total;
  }

  const totalOrders = orders.length;
  const aov = totalOrders > 0 ? Math.round(netSales / totalOrders) : 0;

  return {
    grossSales,
    totalDiscount,
    netSales,
    totalShipping,
    grossCollected,
    totalOrders,
    aov,
  };
}

export function buildDailyTrend(
  orders: ReportOrder[],
  startKey: string,
  endKey: string
): DailyRevenuePoint[] {
  const bucketMap = new Map<string, { netSales: number; orderCount: number }>();

  for (const order of orders) {
    const dateKey = getWibDateKey(order.created_at);
    if (!dateKey) continue;
    const current = bucketMap.get(dateKey) ?? { netSales: 0, orderCount: 0 };
    current.netSales += Number(order.subtotal ?? 0) - Number(order.discount_amount ?? 0);
    current.orderCount += 1;
    bucketMap.set(dateKey, current);
  }

  const startDate = new Date(`${startKey}T00:00:00+07:00`);
  const endDate = new Date(`${endKey}T00:00:00+07:00`);
  const points: DailyRevenuePoint[] = [];

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return points;
  }

  const dayMs = 24 * 60 * 60 * 1000;
  const diffDays = Math.min(
    90,
    Math.max(0, Math.round((endDate.getTime() - startDate.getTime()) / dayMs))
  );

  for (let i = 0; i <= diffDays; i += 1) {
    const cursor = new Date(startDate.getTime() + i * dayMs);
    const key = getWibDateKey(cursor);
    const bucket = bucketMap.get(key) ?? { netSales: 0, orderCount: 0 };
    points.push({
      dateKey: key,
      label: getShortDayMonthLabel(key),
      netSales: bucket.netSales,
      orderCount: bucket.orderCount,
    });
  }

  return points;
}

export function computeTopProducts(orders: ReportOrder[], limit = 5): TopProductEntry[] {
  const productMap = new Map<string, TopProductEntry>();

  for (const order of orders) {
    for (const item of order.items) {
      const key = item.product_id || item.product_name;
      const existing = productMap.get(key) ?? {
        key,
        name: item.product_name || "Produk",
        image: item.product_image,
        quantitySold: 0,
        revenue: 0,
      };

      const qty = Number(item.quantity ?? 0);
      const lineRevenue =
        item.subtotal > 0 ? item.subtotal : Number(item.unit_price ?? 0) * qty;

      existing.quantitySold += qty;
      existing.revenue += lineRevenue;
      if (!existing.image && item.product_image) {
        existing.image = item.product_image;
      }

      productMap.set(key, existing);
    }
  }

  return Array.from(productMap.values())
    .sort((a, b) => {
      if (b.quantitySold !== a.quantitySold) {
        return b.quantitySold - a.quantitySold;
      }
      return b.revenue - a.revenue;
    })
    .slice(0, limit);
}
