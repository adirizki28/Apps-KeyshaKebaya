import { NextRequest, NextResponse } from "next/server";
import { sendPaymentSuccessEmail } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { incrementVoucherUsedCount } from "@/lib/voucher-usage-server";
import type { OrderStatus } from "@/types/database";
import type { MidtransChargeResponse } from "@/types/midtrans";

function mapStatus(
  transactionStatus?: string,
  fraudStatus?: string
): OrderStatus | null {
  if (transactionStatus === "settlement") return "paid";
  if (transactionStatus === "capture") {
    return !fraudStatus || fraudStatus === "accept" ? "paid" : "pending";
  }
  if (
    transactionStatus === "expire" ||
    transactionStatus === "cancel" ||
    transactionStatus === "deny"
  ) {
    return "cancelled";
  }
  if (transactionStatus === "refund" || transactionStatus === "partial_refund") {
    return "refunded";
  }
  if (transactionStatus === "pending") return "pending";
  return null;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: order, error } = await admin
      .from("orders")
      .select(
        "id, order_number, midtrans_order_id, status, user_id, customer_name, customer_email, total_amount, payment_method, voucher_code"
      )
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !order) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    const refId = order.midtrans_order_id || order.order_number;

    if (!serverKey || !refId) {
      return NextResponse.json({ status: order.status });
    }

    const isProduction =
      String(process.env.MIDTRANS_IS_PRODUCTION ?? "").trim().toLowerCase() ===
      "true";
    const midtransBaseUrl = isProduction
      ? "https://api.midtrans.com/v2"
      : "https://api.sandbox.midtrans.com/v2";
    const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;
    const res = await fetch(
      `${midtransBaseUrl}/${encodeURIComponent(refId)}/status`,
      {
        headers: {
          Accept: "application/json",
          Authorization: authHeader,
        },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return NextResponse.json({ status: order.status });
    }

    const data = (await res.json()) as MidtransChargeResponse;
    const nextStatus = mapStatus(data.transaction_status, data.fraud_status);

    if (!nextStatus || nextStatus === order.status) {
      return NextResponse.json({ status: order.status, synced: false });
    }

    const nowIso = new Date().toISOString();

    if (nextStatus === "paid") {
      // Atomic conditional update: hanya 1 request (webhook atau polling) yang boleh memproses transisi pending -> paid
      const { data: updatedOrder, error: updateError } = await admin
        .from("orders")
        .update({
          status: "paid",
          paid_at: nowIso,
          updated_at: nowIso,
        })
        .eq("id", order.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (updateError) {
        return NextResponse.json(
          { error: `Gagal memperbarui status pesanan: ${updateError.message}` },
          { status: 500 }
        );
      }

      if (!updatedOrder) {
        const { data: latest } = await admin
          .from("orders")
          .select("status")
          .eq("id", order.id)
          .maybeSingle();
        return NextResponse.json({
          status: latest?.status ?? order.status,
          synced: false,
        });
      }

      if (order.voucher_code) {
        await incrementVoucherUsedCount(
          order.voucher_code,
          "GET /api/orders/[id]/status"
        );
      }

      const recipient = order.customer_email || user.email;
      if (recipient) {
        try {
          await sendPaymentSuccessEmail({
            to: recipient,
            customerName: order.customer_name,
            orderId: order.id,
            orderNumber: order.order_number,
            totalAmount: order.total_amount,
            paymentMethod: order.payment_method,
          });
        } catch (emailErr) {
          console.error(
            "[GET /api/orders/[id]/status] Gagal kirim email pembayaran:",
            emailErr
          );
        }
      }

      return NextResponse.json({ status: "paid", synced: true });
    }

    if (nextStatus === "cancelled") {
      const { data: cancelledOrder } = await admin
        .from("orders")
        .update({
          status: "cancelled",
          updated_at: nowIso,
        })
        .eq("id", order.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      return NextResponse.json({
        status: cancelledOrder ? "cancelled" : order.status,
        synced: Boolean(cancelledOrder),
      });
    }

    if (nextStatus === "refunded") {
      const { data: refundedOrder } = await admin
        .from("orders")
        .update({
          status: "refunded",
          updated_at: nowIso,
        })
        .eq("id", order.id)
        .in("status", ["paid", "processing", "shipped", "delivered"])
        .select("id")
        .maybeSingle();

      return NextResponse.json({
        status: refundedOrder ? "refunded" : order.status,
        synced: Boolean(refundedOrder),
      });
    }

    return NextResponse.json({ status: order.status, synced: false });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengecek status pembayaran." },
      { status: 500 }
    );
  }
}
