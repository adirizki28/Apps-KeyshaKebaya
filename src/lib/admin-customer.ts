import type { OrderStatus, ProfileGender } from "@/types/database";

export type CustomerSegment = "member" | "new";
export type CustomerPeriodFilter = "all" | "this_week" | "this_month" | "last_3_months";

export interface CustomerSummary {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  birth_date: string | null;
  gender: ProfileGender | null;
  created_at: string;
  segment: CustomerSegment;
  total_orders: number;
  total_spent: number;
  last_order_at: string | null;
}

export function normalizeProfileGender(
  raw: string | null | undefined
): ProfileGender | null {
  const value = String(raw ?? "").trim().toLowerCase();
  if (value === "male" || value === "laki-laki" || value === "laki laki") {
    return "male";
  }
  if (value === "female" || value === "perempuan") {
    return "female";
  }
  return null;
}

export interface AgeBucketStat {
  label: string;
  count: number;
  percent: number;
}

export interface CustomerDemographics {
  femaleCount: number;
  maleCount: number;
  femalePercent: number;
  malePercent: number;
  totalWithGender: number;
  totalWithBirthDate: number;
  totalCompleteProfiles: number;
  ageBuckets: AgeBucketStat[];
}

export function calculateAgeYears(
  birthDateIso: string | null | undefined,
  referenceDate: Date
): number | null {
  if (!birthDateIso) return null;
  const dob = new Date(birthDateIso);
  if (Number.isNaN(dob.getTime())) return null;
  let age = referenceDate.getFullYear() - dob.getFullYear();
  const monthDiff = referenceDate.getMonth() - dob.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && referenceDate.getDate() < dob.getDate())
  ) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : null;
}

export function computeCustomerDemographics(
  customers: Array<Pick<CustomerSummary, "birth_date" | "gender">>,
  referenceNowMs: number
): CustomerDemographics {
  const refDate = new Date(referenceNowMs);
  let femaleCount = 0;
  let maleCount = 0;
  let bUnder18 = 0;
  let b18 = 0;
  let b25 = 0;
  let b35 = 0;
  let b45 = 0;
  let totalWithBirthDate = 0;
  let totalCompleteProfiles = 0;

  for (const c of customers) {
    const hasGender = c.gender === "female" || c.gender === "male";
    if (c.gender === "female") femaleCount += 1;
    else if (c.gender === "male") maleCount += 1;

    const age = calculateAgeYears(c.birth_date, refDate);
    if (age !== null) {
      totalWithBirthDate += 1;
      if (age < 18) bUnder18 += 1;
      else if (age <= 24) b18 += 1;
      else if (age <= 34) b25 += 1;
      else if (age <= 44) b35 += 1;
      else b45 += 1;
    }

    if (hasGender && age !== null) {
      totalCompleteProfiles += 1;
    }
  }

  const totalWithGender = femaleCount + maleCount;
  const femalePercent =
    totalWithGender > 0 ? Math.round((femaleCount / totalWithGender) * 100) : 0;
  const malePercent = totalWithGender > 0 ? 100 - femalePercent : 0;

  const pct = (count: number) =>
    totalWithBirthDate > 0 ? Math.round((count / totalWithBirthDate) * 100) : 0;

  const ageBuckets: AgeBucketStat[] = [
    ...(bUnder18 > 0
      ? [{ label: "< 18", count: bUnder18, percent: pct(bUnder18) }]
      : []),
    { label: "18–24", count: b18, percent: pct(b18) },
    { label: "25–34", count: b25, percent: pct(b25) },
    { label: "35–44", count: b35, percent: pct(b35) },
    { label: "45+", count: b45, percent: pct(b45) },
  ];

  return {
    femaleCount,
    maleCount,
    femalePercent,
    malePercent,
    totalWithGender,
    totalWithBirthDate,
    totalCompleteProfiles,
    ageBuckets,
  };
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
  avatar_url: string | null;
  birth_date: string | null;
  gender: ProfileGender | null;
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
