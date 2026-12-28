import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const admin = createAdminClient();

    const { data: existing, error: fetchError } = await admin
      .from("orders")
      .select("id, status")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: fetchError?.message ?? "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (existing.status === "delivered") {
      return NextResponse.json({ status: "delivered" });
    }

    if (existing.status !== "shipped") {
      return NextResponse.json(
        { error: "Hanya pesanan berstatus Dikirim yang dapat ditandai selesai." },
        { status: 400 }
      );
    }

    const { error: updateError } = await admin
      .from("orders")
      .update({
        status: "delivered",
        shipping_status: "delivered",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updateError) {
      console.error("[POST /api/admin/orders/[id]/complete] Error:", updateError);
      return NextResponse.json(
        { error: `Gagal menyelesaikan pesanan: ${updateError.message}` },
        { status: 500 }
      );
    }

    revalidatePath("/admin/pesanan");
    revalidatePath(`/admin/pesanan/${id}`);
    revalidatePath("/admin/reports");

    return NextResponse.json({ status: "delivered" });
  } catch (err) {
    console.error("[POST /api/admin/orders/[id]/complete] Error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyelesaikan pesanan." },
      { status: 500 }
    );
  }
}
