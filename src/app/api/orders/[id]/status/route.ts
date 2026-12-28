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

    const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;
    const res = await fetch(
      `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(refId)}/status`,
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

    if (nextStatus && nextStatus !== order.status) {
      const updatePayload: Record<string, unknown> = {
        status: nextStatus,
        updated_at: new Date().toISOString(),
      };
      if (nextStatus === "paid") {
        updatePayload.paid_at = new Date().toISOString();
      }
      await admin.from("orders").update(updatePayload).eq("id", order.id);

      const wasAlreadyPaid =
        order.status === "paid" ||
        order.status === "processing" ||
        order.status === "shipped" ||
        order.status === "delivered";

      if (nextStatus === "paid") {
        if (!wasAlreadyPaid && order.voucher_code) {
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
      }

      return NextResponse.json({ status: nextStatus, synced: true });
    }

    return NextResponse.json({ status: order.status, synced: false });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengecek status pembayaran." },
      { status: 500 }
    );
  }
}
