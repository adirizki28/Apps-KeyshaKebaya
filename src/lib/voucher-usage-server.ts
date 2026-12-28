import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Menambah used_count voucher sebesar +1 menggunakan Supabase Admin Client (Service Role)
 * agar tidak terblokir RLS. Aman untuk dipanggil dari webhook maupun polling status.
 */
export async function incrementVoucherUsedCount(
  rawVoucherCode: string | null | undefined,
  contextLabel: string
): Promise<boolean> {
  const normalizedCode = String(rawVoucherCode ?? "").trim().toUpperCase();
  if (!normalizedCode) return false;

  const admin = createAdminClient();
  const { data: voucherRow, error: selectError } = await admin
    .from("vouchers")
    .select("id, code, used_count")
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

  const nextUsedCount = Number(voucherRow.used_count ?? 0) + 1;
  const { error: updateError } = await admin
    .from("vouchers")
    .update({ used_count: nextUsedCount })
    .eq("id", voucherRow.id);

  if (updateError) {
    console.error(
      `[${contextLabel}] Gagal update used_count voucher "${normalizedCode}" ke ${nextUsedCount}:`,
      updateError
    );
    return false;
  }

  revalidatePath("/admin/vouchers");
  return true;
}

/**
 * Mengurangi used_count voucher sebesar -1 (minimal 0) menggunakan Service Role
 * saat pesanan yang sebelumnya memakai voucher dibatalkan.
 */
export async function decrementVoucherUsedCount(
  rawVoucherCode: string | null | undefined,
  contextLabel: string
): Promise<boolean> {
  const normalizedCode = String(rawVoucherCode ?? "").trim().toUpperCase();
  if (!normalizedCode) return false;

  const admin = createAdminClient();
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

  const nextUsedCount = Math.max(0, Number(voucherRow.used_count ?? 0) - 1);
  const { error: updateError } = await admin
    .from("vouchers")
    .update({ used_count: nextUsedCount })
    .eq("id", voucherRow.id);

  if (updateError) {
    console.error(
      `[${contextLabel}] Gagal mengurangi used_count voucher "${normalizedCode}" ke ${nextUsedCount}:`,
      updateError
    );
    return false;
  }

  revalidatePath("/admin/vouchers");
  return true;
}
