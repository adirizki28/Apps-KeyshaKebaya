import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { normalizeSettingsRow } from "@/lib/admin-settings";
import { requireAdminApi } from "@/lib/auth/admin";
import { getResolvedStoreSettings } from "@/lib/store-settings-server";
import { createAdminClient } from "@/lib/supabase/admin";

function isMissingColumnError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  return error.code === "PGRST204" || error.code === "42703";
}

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const settings = await getResolvedStoreSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    console.error("[GET /api/admin/settings] Error:", err);
    return NextResponse.json(
      { error: "Gagal memuat pengaturan toko." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      store_name?: string;
      whatsapp_number?: string;
      store_email?: string;
      is_open?: boolean;
      origin_contact_name?: string;
      origin_contact_phone?: string;
      origin_address?: string;
      origin_postal_code?: string;
    };

    const storeName = String(body.store_name ?? "").trim();
    if (!storeName) {
      return NextResponse.json(
        { error: "Nama Toko wajib diisi." },
        { status: 400 }
      );
    }

    const storeEmail = String(body.store_email ?? "").trim();
    if (storeEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(storeEmail)) {
      return NextResponse.json(
        { error: "Format Email Toko tidak valid." },
        { status: 400 }
      );
    }

    const postalCode = String(body.origin_postal_code ?? "")
      .replace(/\D/g, "")
      .slice(0, 5);
    if (postalCode && postalCode.length !== 5) {
      return NextResponse.json(
        { error: "Kode Pos harus terdiri dari 5 digit angka." },
        { status: 400 }
      );
    }

    const whatsappNumber = String(body.whatsapp_number ?? "").trim();
    const isOpen = body.is_open === undefined ? true : Boolean(body.is_open);

    const corePayload = {
      id: 1,
      store_name: storeName,
      origin_contact_name: String(body.origin_contact_name ?? "").trim(),
      origin_contact_phone: String(body.origin_contact_phone ?? "").trim(),
      origin_address: String(body.origin_address ?? "").trim(),
      origin_postal_code: postalCode,
      updated_at: new Date().toISOString(),
    };

    const extendedPayload = {
      ...corePayload,
      whatsapp_number: whatsappNumber || null,
      store_email: storeEmail || null,
      is_open: isOpen,
    };

    const admin = createAdminClient();
    let result = await admin
      .from("store_settings")
      .upsert(extendedPayload, { onConflict: "id" })
      .select("*")
      .single();

    let optionalColumnsPending = false;
    if (result.error && isMissingColumnError(result.error)) {
      optionalColumnsPending = true;
      result = await admin
        .from("store_settings")
        .upsert(corePayload, { onConflict: "id" })
        .select("*")
        .single();
    }

    if (result.error || !result.data) {
      return NextResponse.json(
        { error: result.error?.message ?? "Gagal menyimpan pengaturan toko." },
        { status: 500 }
      );
    }

    const settings = normalizeSettingsRow(
      result.data as Record<string, unknown>
    );

    if (optionalColumnsPending) {
      settings.whatsapp_number = whatsappNumber;
      settings.store_email = storeEmail;
      settings.is_open = isOpen;
    }

    revalidatePath("/admin/settings");
    return NextResponse.json({ settings, optionalColumnsPending });
  } catch (err) {
    console.error("[PATCH /api/admin/settings] Error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan pengaturan." },
      { status: 500 }
    );
  }
}
