import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { sendOrderShippedEmail } from "@/lib/email";
import { getResolvedStoreSettings } from "@/lib/store-settings-server";
import { createAdminClient } from "@/lib/supabase/admin";

function normalizeApiKey(raw: string): string {
  return raw.replace(/^Bearer\s+/i, "").trim();
}

function normalizeCourierCode(raw: string): string {
  const lower = raw.trim().toLowerCase();
  if (lower.includes("j&t") || lower.includes("jnt")) return "jnt";
  if (lower.includes("jne")) return "jne";
  if (lower.includes("sicepat")) return "sicepat";
  if (lower.includes("anteraja")) return "anteraja";
  if (lower.includes("pos")) return "pos";
  if (lower.includes("tiki")) return "tiki";
  if (lower.includes("grab")) return "grab";
  if (lower.includes("gojek") || lower.includes("gosend")) return "gojek";
  return lower.split(/\s+/)[0] || "jnt";
}

function normalizeCourierType(raw: string | null | undefined): string {
  const lower = (raw ?? "reg").trim().toLowerCase();
  if (lower.includes("ez")) return "ez";
  if (lower.includes("reg")) return "reg";
  if (lower.includes("yes")) return "yes";
  if (lower.includes("oke")) return "oke";
  if (lower.includes("jtr") || lower.includes("trucking")) return "jtr";
  return lower || "reg";
}

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const rawApiKey = process.env.BITESHIP_API_KEY;
    if (!rawApiKey) {
      return NextResponse.json(
        { error: "BITESHIP_API_KEY belum dikonfigurasi di server." },
        { status: 500 }
      );
    }

    const admin = createAdminClient();
    const { data: order, error: orderError } = await admin
      .from("orders")
      .select(
        `
        *,
        order_items (*)
      `
      )
      .eq("id", id)
      .maybeSingle();

    if (orderError || !order) {
      return NextResponse.json(
        { error: orderError?.message ?? "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (order.biteship_order_id || order.tracking_number) {
      return NextResponse.json(
        {
          error:
            "Pesanan ini sudah pernah request pickup atau sudah memiliki nomor resi.",
          biteship_order_id: order.biteship_order_id ?? null,
          tracking_number: order.tracking_number ?? null,
        },
        { status: 409 }
      );
    }

    const statusLower = String(order.status ?? "").toLowerCase();
    const canShip =
      statusLower === "paid" ||
      statusLower === "settlement" ||
      statusLower === "processing";

    if (!canShip) {
      return NextResponse.json(
        {
          error:
            "Pesanan belum dibayar dan belum dapat diproses pengiriman.",
        },
        { status: 400 }
      );
    }

    const storeSettings = await getResolvedStoreSettings();
    const originName = storeSettings.origin_contact_name;
    const originPhone =
      storeSettings.origin_contact_phone || "081234567890";
    const originAddress =
      storeSettings.origin_address || "Sukabumi, Jawa Barat";
    const originPostalCode =
      Number(String(storeSettings.origin_postal_code).replace(/\D/g, "")) ||
      43187;
    const originNote = storeSettings.origin_note;

    const courierCompany = normalizeCourierCode(
      order.shipping_courier || "jnt"
    );
    const courierType = normalizeCourierType(order.shipping_service);
    const destinationPostalCode =
      Number(String(order.shipping_postal_code ?? "").replace(/\D/g, "")) ||
      originPostalCode;

    const orderItems = (order.order_items ?? []) as Array<{
      product_name: string;
      unit_price: number;
      quantity: number;
    }>;

    const biteshipPayload = {
      shipper_contact_name: originName,
      shipper_contact_phone: originPhone,
      shipper_contact_email:
        storeSettings.store_email || "admin@keyshakebaya.shop",
      shipper_organization: storeSettings.store_name || "Keysha Kebaya",
      origin_contact_name: originName,
      origin_contact_phone: originPhone,
      origin_address: originAddress,
      origin_note: originNote,
      origin_postal_code: originPostalCode,
      destination_contact_name: order.customer_name,
      destination_contact_phone: order.customer_phone,
      destination_contact_email: order.customer_email || undefined,
      destination_address: [
        order.shipping_address,
        order.shipping_city,
        order.shipping_province,
      ]
        .filter(Boolean)
        .join(", "),
      destination_postal_code: destinationPostalCode,
      courier_company: courierCompany,
      courier_type: courierType,
      delivery_type: "now",
      order_note: order.notes || `Pesanan #${order.order_number}`,
      items:
        orderItems.length > 0
          ? orderItems.map((item) => ({
              name: item.product_name,
              description: "1 Panel (1,5x2,5m)",
              value: Math.round(item.unit_price),
              quantity: Math.max(1, item.quantity),
              weight: 350,
            }))
          : [
              {
                name: "Kain Kebaya",
                description: "1 Panel (1,5x2,5m)",
                value: Math.round(order.subtotal || order.total_amount),
                quantity: 1,
                weight: 350,
              },
            ],
    };

    const biteshipRes = await fetch("https://api.biteship.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: normalizeApiKey(rawApiKey),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(biteshipPayload),
    });

    const data = (await biteshipRes.json()) as {
      success?: boolean;
      message?: string;
      error?: string;
      id?: string;
      courier?: {
        waybill_id?: string | null;
        company?: string | null;
        type?: string | null;
      };
    };

    if (!biteshipRes.ok || !data.success) {
      return NextResponse.json(
        {
          error:
            data.error ??
            data.message ??
            "Gagal memanggil kurir melalui Biteship API.",
        },
        { status: biteshipRes.ok ? 502 : biteshipRes.status }
      );
    }

    const trackingNumber = data.courier?.waybill_id ?? null;
    const savedCourier = data.courier?.company ?? courierCompany;
    const savedService = data.courier?.type ?? courierType;

    const { error: updateError } = await admin
      .from("orders")
      .update({
        biteship_order_id: data.id ?? null,
        tracking_number: trackingNumber,
        shipping_courier: savedCourier,
        shipping_service: savedService,
        status: "shipped",
        updated_at: new Date().toISOString(),
      })
      .eq("id", order.id);

    if (updateError) {
      return NextResponse.json(
        {
          error: `Kurir berhasil dipanggil, tetapi gagal update database: ${updateError.message}`,
        },
        { status: 500 }
      );
    }

    if (order.customer_email) {
      try {
        await sendOrderShippedEmail({
          to: order.customer_email,
          customerName: order.customer_name,
          orderId: order.id,
          orderNumber: order.order_number,
          statusLabel: "Pesanan Dikirim",
          shippingCourier: savedCourier,
          shippingService: savedService,
          trackingNumber,
        });
      } catch (emailErr) {
        console.error(
          "[POST /api/admin/orders/[id]/ship] Gagal kirim email:",
          emailErr
        );
      }
    }

    return NextResponse.json({
      success: true,
      biteship_order_id: data.id ?? null,
      tracking_number: trackingNumber,
      shipping_courier: savedCourier,
      shipping_service: savedService,
      status: "shipped",
    });
  } catch (err) {
    console.error("[POST /api/admin/orders/[id]/ship] Unexpected error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memanggil kurir." },
      { status: 500 }
    );
  }
}
