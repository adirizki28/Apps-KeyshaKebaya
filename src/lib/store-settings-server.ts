import {
  normalizeSettingsRow,
  type AdminStoreSettings,
} from "@/lib/admin-settings";
import { createAdminClient } from "@/lib/supabase/admin";

function pickFirstNonEmpty(...values: Array<string | null | undefined>): string {
  for (const val of values) {
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return "";
}

/**
 * Mengambil konfigurasi toko & alamat asal Biteship dengan pola:
 * DB First (`store_settings` id = 1), lalu fallback ke environment variable `STORE_ORIGIN_*`.
 * Hanya boleh dipanggil di server-side (Server Component / API Route).
 */
export async function getResolvedStoreSettings(): Promise<AdminStoreSettings> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("store_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  const dbRow = normalizeSettingsRow(data as Record<string, unknown> | null);

  return {
    ...dbRow,
    store_name: pickFirstNonEmpty(
      dbRow.store_name,
      process.env.STORE_ORIGIN_NAME,
      "Keysha Kebaya"
    ),
    store_email: pickFirstNonEmpty(
      dbRow.store_email,
      process.env.STORE_ORIGIN_EMAIL
    ),
    origin_contact_name: pickFirstNonEmpty(
      dbRow.origin_contact_name,
      process.env.STORE_ORIGIN_NAME,
      "Keysha Kebaya"
    ),
    origin_contact_phone: pickFirstNonEmpty(
      dbRow.origin_contact_phone,
      process.env.STORE_ORIGIN_PHONE
    ),
    origin_address: pickFirstNonEmpty(
      dbRow.origin_address,
      process.env.STORE_ORIGIN_ADDRESS
    ),
    origin_postal_code: pickFirstNonEmpty(
      dbRow.origin_postal_code,
      process.env.STORE_ORIGIN_POSTAL_CODE,
      process.env.ORIGIN_POSTAL_CODE,
      process.env.BITESHIP_ORIGIN_POSTAL_CODE,
      "43187"
    ),
    origin_note: pickFirstNonEmpty(
      dbRow.origin_note,
      process.env.STORE_ORIGIN_NOTE,
      "Paket kain kebaya, mohon hati-hati."
    ),
  };
}
