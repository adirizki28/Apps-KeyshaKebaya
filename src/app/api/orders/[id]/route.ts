import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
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
    const isUuid = UUID_REGEX.test(id);

    let orderQuery = admin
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
      .eq("user_id", user.id);

    orderQuery = isUuid
      ? orderQuery.eq("id", id)
      : orderQuery.eq("order_number", id);

    const [orderRes, settingsRes] = await Promise.all([
      orderQuery.maybeSingle(),
      admin
        .from("store_settings")
        .select("whatsapp_number")
        .limit(1)
        .maybeSingle(),
    ]);

    if (orderRes.error) {
      console.error("[GET /api/orders/[id]] Supabase error:", orderRes.error);
      return NextResponse.json(
        { error: `Gagal memuat pesanan: ${orderRes.error.message}` },
        { status: 500 }
      );
    }

    if (!orderRes.data) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan untuk akun ini." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      order: {
        ...orderRes.data,
        order_items: orderRes.data.order_items ?? [],
      },
      whatsapp_number: settingsRes.data?.whatsapp_number ?? null,
    });
  } catch (err) {
    console.error("[GET /api/orders/[id]] Unexpected error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memuat pesanan." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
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

    const body = (await req.json()) as {
      action?: string;
      cancel_reason?: string | null;
    };

    if (body.action === "complete") {
      const admin = createAdminClient();
      const { data: existing, error: fetchError } = await admin
        .from("orders")
        .select("id, status")
        .eq("id", id)
        .eq("user_id", user.id)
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
          { error: "Pesanan belum dapat dikonfirmasi diterima." },
          { status: 400 }
        );
      }

      const { error: completeError } = await admin
        .from("orders")
        .update({
          status: "delivered",
          shipping_status: "delivered",
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("user_id", user.id);

      if (completeError) {
        console.error("[PATCH /api/orders/[id]] Complete error:", completeError);
        return NextResponse.json(
          { error: `Gagal mengonfirmasi pesanan: ${completeError.message}` },
          { status: 500 }
        );
      }

      return NextResponse.json({ status: "delivered" });
    }

    if (body.action !== "cancel") {
      return NextResponse.json(
        { error: "Aksi tidak valid." },
        { status: 400 }
      );
    }

    const cancelReason = String(body.cancel_reason ?? "").trim() || null;

    const admin = createAdminClient();
    const { data: existing, error: fetchError } = await admin
      .from("orders")
      .select("id, status, voucher_code")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: fetchError?.message ?? "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (existing.status !== "pending") {
      return NextResponse.json(
        {
          error:
            "Pesanan hanya dapat dibatalkan saat masih menunggu pembayaran.",
        },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();

    // Atomic conditional update: hanya batalkan jika status masih pending
    let { data: cancelledOrder, error: updateError } = await admin
      .from("orders")
      .update({
        status: "cancelled",
        cancel_reason: cancelReason,
        updated_at: nowIso,
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    // Fallback aman apabila kolom cancel_reason belum ditambahkan di tabel orders
    if (
      updateError &&
      (updateError.code === "PGRST204" || updateError.code === "42703")
    ) {
      console.error(
        "[PATCH /api/orders/[id]] Kolom cancel_reason belum ada di orders, melanjutkan update status tanpa cancel_reason."
      );
      const fallbackRes = await admin
        .from("orders")
        .update({
          status: "cancelled",
          updated_at: nowIso,
        })
        .eq("id", id)
        .eq("user_id", user.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();
      cancelledOrder = fallbackRes.data;
      updateError = fallbackRes.error;
    }

    if (updateError) {
      console.error("[PATCH /api/orders/[id]] Update error:", updateError);
      return NextResponse.json(
        { error: `Gagal membatalkan pesanan: ${updateError.message}` },
        { status: 500 }
      );
    }

    if (!cancelledOrder) {
      return NextResponse.json(
        {
          error:
            "Pesanan tidak dapat dibatalkan karena statusnya sudah berubah.",
        },
        { status: 409 }
      );
    }

    // Catatan: used_count voucher hanya ditambahkan saat transisi pending -> paid,
    // sehingga pembatalan pesanan pending tidak perlu mengurangi used_count.

    return NextResponse.json({
      status: "cancelled",
      cancel_reason: cancelReason,
    });
  } catch (err) {
    console.error("[PATCH /api/orders/[id]] Unexpected error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat membatalkan pesanan." },
      { status: 500 }
    );
  }
}
