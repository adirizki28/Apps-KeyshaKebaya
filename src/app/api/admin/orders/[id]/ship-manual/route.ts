import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { sendOrderShippedEmail } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await req.json()) as {
      courier_company?: string;
      tracking_number?: string;
    };

    const courierCompany = String(body.courier_company ?? "").trim();
    const trackingNumber = String(body.tracking_number ?? "").trim();

    if (!courierCompany || !trackingNumber) {
      return NextResponse.json(
        { error: "Kurir dan Nomor Resi wajib diisi." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: existingOrder, error: fetchError } = await admin
      .from("orders")
      .select("id, status")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !existingOrder) {
      return NextResponse.json(
        { error: fetchError?.message ?? "Pesanan tidak ditemukan." },
        { status: fetchError ? 500 : 404 }
      );
    }

    const currentStatus = String(existingOrder.status ?? "").toLowerCase();
    if (currentStatus !== "paid" && currentStatus !== "processing") {
      return NextResponse.json(
        {
          error:
            "Resi manual hanya dapat disimpan untuk pesanan berstatus Dibayar atau Perlu Dikemas.",
        },
        { status: 400 }
      );
    }

    const { data: updatedOrder, error } = await admin
      .from("orders")
      .update({
        shipping_courier: courierCompany,
        tracking_number: trackingNumber,
        status: "shipped",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .in("status", ["paid", "processing"])
      .select(
        "id, order_number, customer_name, customer_email, shipping_courier, shipping_service, tracking_number"
      )
      .maybeSingle();

    if (error || !updatedOrder) {
      return NextResponse.json(
        {
          error:
            error?.message ??
            "Pesanan tidak dapat diperbarui karena statusnya sudah berubah.",
        },
        { status: error ? 500 : 409 }
      );
    }

    if (updatedOrder.customer_email) {
      try {
        await sendOrderShippedEmail({
          to: updatedOrder.customer_email,
          customerName: updatedOrder.customer_name,
          orderId: updatedOrder.id,
          orderNumber: updatedOrder.order_number,
          statusLabel: "Pesanan Dikirim",
          shippingCourier: updatedOrder.shipping_courier,
          shippingService: updatedOrder.shipping_service,
          trackingNumber: updatedOrder.tracking_number,
        });
      } catch (emailErr) {
        console.error(
          "[PATCH /api/admin/orders/[id]/ship-manual] Gagal kirim email:",
          emailErr
        );
      }
    }

    return NextResponse.json({
      success: true,
      shipping_courier: updatedOrder.shipping_courier,
      tracking_number: updatedOrder.tracking_number,
      status: "shipped",
    });
  } catch (err) {
    console.error(
      "[PATCH /api/admin/orders/[id]/ship-manual] Unexpected error:",
      err
    );
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan resi manual." },
      { status: 500 }
    );
  }
}
