import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import {
  VOUCHER_SELECT_COLUMNS,
  normalizeVoucherRow,
} from "@/lib/admin-voucher";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("vouchers")
    .select(VOUCHER_SELECT_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const vouchers = (data ?? []).map((row) =>
    normalizeVoucherRow(row as Record<string, unknown>)
  );

  return NextResponse.json({ vouchers });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      code?: string;
      category?: string;
      discount_percent?: number;
      max_discount?: number | null;
      min_purchase?: number;
      quota?: number;
      expires_at?: string | null;
      is_active?: boolean;
    };

    const code = String(body.code ?? "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");

    if (!code) {
      return NextResponse.json(
        { error: "Kode voucher wajib diisi." },
        { status: 400 }
      );
    }

    const discountPercent = Math.round(Number(body.discount_percent ?? 0));
    if (!Number.isFinite(discountPercent) || discountPercent < 1 || discountPercent > 100) {
      return NextResponse.json(
        { error: "Diskon wajib diisi antara 1% hingga 100%." },
        { status: 400 }
      );
    }

    const minPurchase = Math.max(0, Math.round(Number(body.min_purchase ?? 0)));
    const quota = Math.max(1, Math.round(Number(body.quota ?? 0)));
    if (!Number.isFinite(quota) || quota < 1) {
      return NextResponse.json(
        { error: "Kuota voucher minimal 1." },
        { status: 400 }
      );
    }

    const category = body.category === "member" ? "member" : "promo";
    const maxDiscountRaw = body.max_discount;
    const maxDiscount =
      maxDiscountRaw !== null &&
      maxDiscountRaw !== undefined &&
      String(maxDiscountRaw).trim() !== "" &&
      Number.isFinite(Number(maxDiscountRaw)) &&
      Number(maxDiscountRaw) > 0
        ? Math.round(Number(maxDiscountRaw))
        : null;

    let expiresAt: string | null = null;
    if (body.expires_at && String(body.expires_at).trim()) {
      const parsed = new Date(String(body.expires_at));
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json(
          { error: "Format tanggal berakhir tidak valid." },
          { status: 400 }
        );
      }
      expiresAt = parsed.toISOString();
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("vouchers")
      .insert({
        code,
        category,
        discount_percent: discountPercent,
        max_discount: maxDiscount,
        min_purchase: minPurchase,
        quota,
        used_count: 0,
        is_active: body.is_active ?? true,
        expires_at: expiresAt,
      })
      .select(VOUCHER_SELECT_COLUMNS)
      .single();

    if (error || !data) {
      if (error?.code === "23505") {
        return NextResponse.json(
          { error: `Kode voucher "${code}" sudah digunakan.` },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: error?.message ?? "Gagal menyimpan voucher." },
        { status: 500 }
      );
    }

    const normalized = normalizeVoucherRow(data as Record<string, unknown>);
    revalidatePath("/admin/vouchers");

    return NextResponse.json({ voucher: normalized }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/admin/vouchers] Error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menambahkan voucher." },
      { status: 500 }
    );
  }
}
