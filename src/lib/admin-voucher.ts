export type VoucherCategory = "promo" | "member";

export interface AdminVoucher {
  id: string;
  code: string;
  category: VoucherCategory;
  discount_percent: number;
  max_discount: number | null;
  min_purchase: number;
  quota: number;
  used_count: number;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
}

export const VOUCHER_SELECT_COLUMNS =
  "id, code, category, discount_percent, max_discount, min_purchase, quota, used_count, is_active, expires_at, created_at";

export function normalizeVoucherRow(
  row: Record<string, unknown>
): AdminVoucher {
  const rawCategory = String(row.category ?? "").toLowerCase();
  const rawDescription = String(row.description ?? "").toLowerCase();
  const category: VoucherCategory =
    rawCategory === "member" || rawDescription.includes("member")
      ? "member"
      : "promo";

  const discountPercent = Number(
    row.discount_percent ?? row.discount_value ?? 0
  );
  const maxDiscountRaw = row.max_discount;
  const maxDiscount =
    maxDiscountRaw !== null &&
    maxDiscountRaw !== undefined &&
    Number.isFinite(Number(maxDiscountRaw))
      ? Number(maxDiscountRaw)
      : null;

  const minPurchase = Number(row.min_purchase ?? 0);
  const quota = Number(row.quota ?? row.usage_limit ?? 0);
  const usedCount = Number(row.used_count ?? 0);

  return {
    id: String(row.id ?? ""),
    code: String(row.code ?? "").toUpperCase(),
    category,
    discount_percent: Number.isFinite(discountPercent) ? discountPercent : 0,
    max_discount: maxDiscount,
    min_purchase: Number.isFinite(minPurchase) ? minPurchase : 0,
    quota: Number.isFinite(quota) ? quota : 0,
    used_count: Number.isFinite(usedCount) ? usedCount : 0,
    is_active: Boolean(row.is_active),
    expires_at: row.expires_at ? String(row.expires_at) : null,
    created_at: row.created_at ? String(row.created_at) : "",
  };
}

export function isVoucherExpired(expiresAt: string | null): boolean {
  if (!expiresAt) return false;
  const time = new Date(expiresAt).getTime();
  if (Number.isNaN(time)) return false;
  return time < Date.now();
}

export function isVoucherActive(voucher: Pick<AdminVoucher, "is_active" | "expires_at">): boolean {
  return voucher.is_active && !isVoucherExpired(voucher.expires_at);
}

const INDONESIAN_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function formatVoucherExpiry(expiresAt: string | null): string {
  if (!expiresAt) return "Tanpa batas";
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return "-";
  const day = date.getDate();
  const month = INDONESIAN_MONTHS[date.getMonth()] ?? "";
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export function toDateInputValue(isoString: string | null): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatShortDate(dateValue: string): string {
  if (!dateValue) return "";
  const parts = dateValue.split("-");
  if (parts.length !== 3) return "";
  const [year, month, day] = parts;
  return `${day}/${month}/${year.slice(-2)}`;
}
