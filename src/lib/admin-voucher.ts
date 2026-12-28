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

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Mengubah timestamp/tanggal voucher ke epoch ms UTC secara konsisten.
 * Format date-only `YYYY-MM-DD` dianggap berlaku sampai akhir hari WIB (`23:59:59.999+07:00`).
 */
export function parseVoucherExpiryTimestamp(expiresAt: string | null): number | null {
  if (!expiresAt) return null;
  const trimmed = expiresAt.trim();
  if (!trimmed) return null;

  const normalized = DATE_ONLY_REGEX.test(trimmed)
    ? `${trimmed}T23:59:59.999+07:00`
    : trimmed;

  const time = new Date(normalized).getTime();
  return Number.isNaN(time) ? null : time;
}

export function isVoucherExpired(expiresAt: string | null): boolean {
  const time = parseVoucherExpiryTimestamp(expiresAt);
  if (time === null) return false;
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

function toSafeNumber(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === "") return fallback;
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

export function getVoucherQuota(
  voucher: Record<string, unknown>
): number | null {
  const raw = voucher.quota ?? voucher.usage_limit;
  if (raw === null || raw === undefined || raw === "") return null;
  const num = Number(raw);
  return Number.isFinite(num) ? Math.max(0, Math.round(num)) : null;
}

/**
 * Menghitung potongan diskon voucher secara aman (anti-NaN).
 * Mendukung skema aktual Supabase (`discount_percent`, `max_discount`, `min_purchase`)
 * sekaligus fallback skema lama (`discount_type`, `discount_value`, `amount`).
 */
export function calculateVoucherDiscount(
  voucher: Record<string, unknown>,
  subtotal: number
): number {
  const safeSubtotal = Math.max(0, Math.round(toSafeNumber(subtotal, 0)));
  const minPurchase = Math.max(0, toSafeNumber(voucher.min_purchase, 0));

  if (safeSubtotal <= 0 || safeSubtotal < minPurchase) {
    return 0;
  }

  let calculated = 0;

  if (
    voucher.discount_percent !== undefined &&
    voucher.discount_percent !== null &&
    voucher.discount_percent !== ""
  ) {
    const percent = Math.max(
      0,
      Math.min(100, toSafeNumber(voucher.discount_percent, 0))
    );
    calculated = Math.round((safeSubtotal * percent) / 100);
  } else {
    const discountType = String(voucher.discount_type ?? "").toLowerCase();
    const rawValue = toSafeNumber(
      voucher.discount_value ?? voucher.amount,
      0
    );

    if (discountType === "percentage" || discountType === "percent") {
      const percent = Math.max(0, Math.min(100, rawValue));
      calculated = Math.round((safeSubtotal * percent) / 100);
    } else {
      calculated = Math.round(Math.max(0, rawValue));
    }
  }

  const maxDiscountRaw = voucher.max_discount;
  if (
    maxDiscountRaw !== null &&
    maxDiscountRaw !== undefined &&
    maxDiscountRaw !== ""
  ) {
    const maxDiscount = toSafeNumber(maxDiscountRaw, 0);
    if (maxDiscount > 0) {
      calculated = Math.min(calculated, Math.round(maxDiscount));
    }
  }

  if (!Number.isFinite(calculated)) return 0;
  return Math.max(0, Math.min(calculated, safeSubtotal));
}
