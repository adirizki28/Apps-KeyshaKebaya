import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: authError?.message ?? "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("orders")
      .select(
        `
        *,
        order_items (
          *,
          products ( images, name )
        )
      `
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[GET /api/orders] Supabase error:", error);
      return NextResponse.json(
        { error: `Gagal memuat pesanan: ${error.message}` },
        { status: 500 }
      );
    }

    const orders = (data ?? []).map((order) => ({
      ...order,
      order_items: order.order_items ?? [],
    }));

    return NextResponse.json({ orders });
  } catch (err) {
    console.error("[GET /api/orders] Unexpected error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memuat daftar pesanan." },
      { status: 500 }
    );
  }
}
