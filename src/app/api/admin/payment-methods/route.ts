import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("payment_methods")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ paymentMethods: data ?? [] });
  } catch (err) {
    console.error("[GET /api/admin/payment-methods] Error:", err);
    return NextResponse.json(
      { error: "Gagal memuat daftar metode pembayaran." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      id?: string;
      code?: string;
      is_active?: boolean;
    };

    if (typeof body.is_active !== "boolean") {
      return NextResponse.json(
        { error: "Nilai status aktif tidak valid." },
        { status: 400 }
      );
    }

    const id = typeof body.id === "string" ? body.id.trim() : "";
    const code = typeof body.code === "string" ? body.code.trim() : "";

    if (!id && !code) {
      return NextResponse.json(
        { error: "ID atau kode metode pembayaran wajib diisi." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    let query = admin
      .from("payment_methods")
      .update({ is_active: body.is_active });

    query = id ? query.eq("id", id) : query.eq("code", code);

    const { data, error } = await query.select("*").maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json(
        { error: "Metode pembayaran tidak ditemukan." },
        { status: 404 }
      );
    }

    revalidatePath("/admin/settings");
    revalidatePath("/checkout");
    return NextResponse.json({ paymentMethod: data });
  } catch (err) {
    console.error("[PATCH /api/admin/payment-methods] Error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui status metode pembayaran." },
      { status: 500 }
    );
  }
}
