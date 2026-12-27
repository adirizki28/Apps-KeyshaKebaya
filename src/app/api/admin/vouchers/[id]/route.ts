import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import {
  VOUCHER_SELECT_COLUMNS,
  normalizeVoucherRow,
} from "@/lib/admin-voucher";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("vouchers")
    .select(VOUCHER_SELECT_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json(
      { error: "Voucher tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    voucher: normalizeVoucherRow(data as Record<string, unknown>),
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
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

    const updatePayload: Record<string, unknown> = {};

    if (body.code !== undefined) {
      const code = String(body.code).trim().toUpperCase().replace(/\s+/g, "");
      if (!code) {
        return NextResponse.json(
          { error: "Kode voucher wajib diisi." },
          { status: 400 }
        );
      }
      updatePayload.code = code;
    }

    if (body.discount_percent !== undefined) {
      const discount = Math.round(Number(body.discount_percent));
      if (!Number.isFinite(discount) || discount < 1 || discount > 100) {
        return NextResponse.json(
          { error: "Diskon wajib diisi antara 1% hingga 100%." },
          { status: 400 }
        );
      }
      updatePayload.discount_percent = discount;
    }

    if (body.min_purchase !== undefined) {
      updatePayload.min_purchase = Math.max(
        0,
        Math.round(Number(body.min_purchase))
      );
    }

    if (body.quota !== undefined) {
      const quota = Math.round(Number(body.quota));
      if (!Number.isFinite(quota) || quota < 1) {
        return NextResponse.json(
          { error: "Kuota voucher minimal 1." },
          { status: 400 }
        );
      }
      updatePayload.quota = quota;
    }

    if (body.expires_at !== undefined) {
      if (!body.expires_at || !String(body.expires_at).trim()) {
        updatePayload.expires_at = null;
      } else {
        const parsed = new Date(String(body.expires_at));
        if (Number.isNaN(parsed.getTime())) {
          return NextResponse.json(
            { error: "Format tanggal berakhir tidak valid." },
            { status: 400 }
          );
        }
        updatePayload.expires_at = parsed.toISOString();
      }
    }

    if (body.is_active !== undefined) {
      updatePayload.is_active = Boolean(body.is_active);
    }

    if (body.category !== undefined) {
      updatePayload.category =
        body.category === "member" ? "member" : "promo";
    }

    if (body.max_discount !== undefined) {
      const maxDiscountRaw = body.max_discount;
      updatePayload.max_discount =
        maxDiscountRaw !== null &&
        maxDiscountRaw !== undefined &&
        String(maxDiscountRaw).trim() !== "" &&
        Number.isFinite(Number(maxDiscountRaw)) &&
        Number(maxDiscountRaw) > 0
          ? Math.round(Number(maxDiscountRaw))
          : null;
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json(
        { error: "Tidak ada perubahan yang dikirim." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("vouchers")
      .update(updatePayload)
      .eq("id", id)
      .select(VOUCHER_SELECT_COLUMNS)
      .maybeSingle();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "Kode voucher sudah digunakan oleh voucher lain." },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json(
        { error: "Voucher tidak ditemukan." },
        { status: 404 }
      );
    }

    const normalized = normalizeVoucherRow(data as Record<string, unknown>);
    revalidatePath("/admin/vouchers");
    revalidatePath(`/admin/vouchers/${id}`);

    return NextResponse.json({ voucher: normalized });
  } catch (err) {
    console.error("[PATCH /api/admin/vouchers/[id]] Error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui voucher." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const admin = createAdminClient();
    const { error } = await admin.from("vouchers").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidatePath("/admin/vouchers");
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/admin/vouchers/[id]] Error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus voucher." },
      { status: 500 }
    );
  }
}
