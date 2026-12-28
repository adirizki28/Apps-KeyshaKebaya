import { NextRequest, NextResponse } from "next/server";
import { translateTrackingNote } from "@/lib/order-utils";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export interface TrackingHistoryItem {
  note: string;
  updated_at: string;
  status: string;
}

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
  return lower.split(/\s+/)[0] || lower;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const admin = createAdminClient();
    const { data: order, error } = await admin
      .from("orders")
      .select("id, user_id, tracking_number, shipping_courier, status")
      .eq("id", orderId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !order) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (!order.tracking_number || !order.shipping_courier) {
      return NextResponse.json({
        success: true,
        has_tracking: false,
        history: [] as TrackingHistoryItem[],
      });
    }

    const rawApiKey = process.env.BITESHIP_API_KEY;
    if (!rawApiKey) {
      return NextResponse.json(
        { error: "BITESHIP_API_KEY belum dikonfigurasi." },
        { status: 500 }
      );
    }

    const courierCode = normalizeCourierCode(order.shipping_courier);
    const waybillId = order.tracking_number.trim();
    const trackingUrl = `https://api.biteship.com/v1/trackings/${encodeURIComponent(waybillId)}/couriers/${encodeURIComponent(courierCode)}`;

    const biteshipRes = await fetch(trackingUrl, {
      headers: {
        Authorization: normalizeApiKey(rawApiKey),
        Accept: "application/json",
      },
      cache: "no-store",
    });

    const data = (await biteshipRes.json()) as {
      success?: boolean;
      message?: string;
      error?: string;
      code?: number;
      status?: string;
      history?: TrackingHistoryItem[];
    };

    if (!biteshipRes.ok || !data.success) {
      return NextResponse.json({
        success: false,
        has_tracking: true,
        waybill_id: waybillId,
        courier_code: courierCode,
        history: [] as TrackingHistoryItem[],
        message:
          "Riwayat pelacakan belum tersedia. Silakan cek kembali secara berkala.",
      });
    }

    const translatedHistory = Array.isArray(data.history)
      ? data.history.map((item) => ({
          ...item,
          note: translateTrackingNote(item.status, item.note),
        }))
      : [];

    return NextResponse.json({
      success: true,
      has_tracking: true,
      waybill_id: waybillId,
      courier_code: courierCode,
      status: data.status ?? order.status,
      history: translatedHistory,
    });
  } catch (err) {
    console.error("[GET /api/shipping/tracking/[orderId]] Unexpected error:", err);
    return NextResponse.json(
      { error: "Gagal mengambil riwayat pelacakan." },
      { status: 500 }
    );
  }
}
