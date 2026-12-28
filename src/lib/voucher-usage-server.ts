import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

const MAX_CAS_RETRIES = 5;

/**
 * Menambah used_count voucher sebesar +1 secara atomik (optimistic CAS retry loop)
 * menggunakan Supabase Admin Client (Service Role) agar tidak terblokir RLS dan
 * aman terhadap concurrent request dari webhook maupun polling status.
 */
export async function incrementVoucherUsedCount(
  rawVoucherCode: string | null | undefined,
  contextLabel: string
): Promise<boolean> {
  const normalizedCode = String(rawVoucherCode ?? "").trim().toUpperCase();
  if (!normalizedCode) return false;

  const admin = createAdminClient();

  for (let attempt = 1; attempt <= MAX_CAS_RETRIES; attempt++) {
    const { data: voucherRow, error: selectError } = await admin
      .from("vouchers")
      .select("id, code, used_count, quota")
      .ilike("code", normalizedCode)
      .maybeSingle();

    if (selectError) {
      console.error(
        `[${contextLabel}] Gagal mencari voucher "${normalizedCode}":`,
        selectError
      );
      return false;
    }

    if (!voucherRow) {
      console.error(
        `[${contextLabel}] Voucher "${normalizedCode}" tidak ditemukan di tabel vouchers.`
      );
      return false;
    }

    const currentUsedCount = Number(voucherRow.used_count ?? 0);
    const nextUsedCount = currentUsedCount + 1;

    const { data: updatedRow, error: updateError } = await admin
      .from("vouchers")
      .update({ used_count: nextUsedCount })
      .eq("id", voucherRow.id)
      .eq("used_count", currentUsedCount)
      .select("id")
      .maybeSingle();

    if (updateError) {
      console.error(
        `[${contextLabel}] Gagal update used_count voucher "${normalizedCode}" ke ${nextUsedCount}:`,
        updateError
      );
      return false;
    }

    if (updatedRow) {
      revalidatePath("/admin/vouchers");
      return true;
    }
  }

  console.error(
    `[${contextLabel}] Konflik konkuren saat increment voucher "${normalizedCode}" setelah ${MAX_CAS_RETRIES} percobaan.`
  );
  return false;
}

/**
 * Mengurangi used_count voucher sebesar -1 (minimal 0) secara atomik (optimistic CAS retry loop)
 * menggunakan Service Role saat pesanan yang sebelumnya memakai voucher dibatalkan.
 */
export async function decrementVoucherUsedCount(
  rawVoucherCode: string | null | undefined,
  contextLabel: string
): Promise<boolean> {
  const normalizedCode = String(rawVoucherCode ?? "").trim().toUpperCase();
  if (!normalizedCode) return false;

  const admin = createAdminClient();

  for (let attempt = 1; attempt <= MAX_CAS_RETRIES; attempt++) {
    const { data: voucherRow, error: selectError } = await admin
      .from("vouchers")
      .select("id, code, used_count")
      .ilike("code", normalizedCode)
      .maybeSingle();

    if (selectError) {
      console.error(
        `[${contextLabel}] Gagal mencari voucher "${normalizedCode}" untuk decrement:`,
        selectError
      );
      return false;
    }

    if (!voucherRow) {
      console.error(
        `[${contextLabel}] Voucher "${normalizedCode}" tidak ditemukan saat decrement.`
      );
      return false;
    }

    const currentUsedCount = Number(voucherRow.used_count ?? 0);
    if (currentUsedCount <= 0) {
      return true;
    }

    const nextUsedCount = Math.max(0, currentUsedCount - 1);
    const { data: updatedRow, error: updateError } = await admin
      .from("vouchers")
      .update({ used_count: nextUsedCount })
      .eq("id", voucherRow.id)
      .eq("used_count", currentUsedCount)
      .select("id")
      .maybeSingle();

    if (updateError) {
      console.error(
        `[${contextLabel}] Gagal mengurangi used_count voucher "${normalizedCode}" ke ${nextUsedCount}:`,
        updateError
      );
      return false;
    }

    if (updatedRow) {
      revalidatePath("/admin/vouchers");
      return true;
    }
  }

  console.error(
    `[${contextLabel}] Konflik konkuren saat decrement voucher "${normalizedCode}" setelah ${MAX_CAS_RETRIES} percobaan.`
  );
  return false;
}
