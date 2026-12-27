export interface AdminStoreSettings {
  id: number;
  store_name: string;
  whatsapp_number: string;
  store_email: string;
  is_open: boolean;
  origin_contact_name: string;
  origin_contact_phone: string;
  origin_address: string;
  origin_postal_code: string;
  origin_note: string;
  origin_area_id: string | null;
  updated_at: string | null;
}

export function normalizeSettingsRow(
  row: Record<string, unknown> | null
): AdminStoreSettings {
  return {
    id: Number(row?.id ?? 1),
    store_name: String(row?.store_name ?? "Keysha Kebaya"),
    whatsapp_number: String(row?.whatsapp_number ?? ""),
    store_email: String(row?.store_email ?? ""),
    is_open: row?.is_open === undefined ? true : Boolean(row.is_open),
    origin_contact_name: String(row?.origin_contact_name ?? ""),
    origin_contact_phone: String(row?.origin_contact_phone ?? ""),
    origin_address: String(row?.origin_address ?? ""),
    origin_postal_code: String(row?.origin_postal_code ?? ""),
    origin_note: String(row?.origin_note ?? ""),
    origin_area_id: row?.origin_area_id ? String(row.origin_area_id) : null,
    updated_at: row?.updated_at ? String(row.updated_at) : null,
  };
}
