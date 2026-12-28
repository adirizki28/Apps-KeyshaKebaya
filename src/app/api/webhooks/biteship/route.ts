import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

interface BiteshipWebhookBody {
  event?: string;
  order_id?: string;
  id?: string;
  courier_waybill_id?: string;
  waybill_id?: string;
  courier_tracking_id?: string;
  status?: string;
  courier?: {
    waybill_id?: string | null;
    tracking_id?: string | null;
    status?: string | null;
  };
}

const VALID_TRACKING_STATUSES = new Set([
  "confirmed",
  "allocated",
  "picking_up",
  "picked",
  "dropping_off",
  "in_transit",
  "delivered",
  "on_hold",
  "cancelled",
  "rejected",
  "returned",
  "disposed",
]);

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as BiteshipWebhookBody;
    const rawStatus = String(
      body.status ?? body.courier?.status ?? ""
    )
      .trim()
      .toLowerCase();

    const biteshipOrderId = String(body.order_id ?? body.id ?? "").trim();
    const waybillId = String(
      body.courier_waybill_id ??
        body.waybill_id ??
        body.courier?.waybill_id ??
        ""
    ).trim();

    if (!biteshipOrderId && !waybillId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    if (!rawStatus || !VALID_TRACKING_STATUSES.has(rawStatus)) {
      return NextResponse.json({ ok: true, ignored: true, status: rawStatus });
    }

    const admin = createAdminClient();
    let orderQuery = admin
      .from("orders")
      .select("id, status, shipping_status");

    if (biteshipOrderId && waybillId) {
      orderQuery = orderQuery.or(
        `biteship_order_id.eq.${biteshipOrderId},tracking_number.eq.${waybillId}`
      );
    } else if (biteshipOrderId) {
      orderQuery = orderQuery.eq("biteship_order_id", biteshipOrderId);
    } else {
      orderQuery = orderQuery.eq("tracking_number", waybillId);
    }

    const { data: order, error: findError } = await orderQuery.maybeSingle();

    if (findError) {
      console.error("[POST /api/webhooks/biteship] Find error:", findError);
      return NextResponse.json(
        { error: findError.message },
        { status: 500 }
      );
    }

    if (!order) {
      return NextResponse.json({ ok: true, matched: false });
    }

    const nowIso = new Date().toISOString();
    const updatePayload: Record<string, unknown> = {
      shipping_status: rawStatus,
      updated_at: nowIso,
    };

    if (rawStatus === "delivered") {
      updatePayload.status = "delivered";
    } else if (
      (rawStatus === "picking_up" ||
        rawStatus === "picked" ||
        rawStatus === "dropping_off" ||
        rawStatus === "in_transit") &&
      order.status !== "delivered" &&
      order.status !== "cancelled"
    ) {
      updatePayload.status = "shipped";
    }

    const { error: updateError } = await admin
      .from("orders")
      .update(updatePayload)
      .eq("id", order.id);

    if (updateError) {
      console.error("[POST /api/webhooks/biteship] Update error:", updateError);
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 }
      );
    }

    revalidatePath("/admin/pesanan");
    revalidatePath(`/admin/pesanan/${order.id}`);
    revalidatePath("/admin/reports");

    return NextResponse.json({
      ok: true,
      order_id: order.id,
      shipping_status: rawStatus,
      status: updatePayload.status ?? order.status,
    });
  } catch (err) {
    console.error("[POST /api/webhooks/biteship] Error:", err);
    return NextResponse.json({ ok: true });
  }
}
