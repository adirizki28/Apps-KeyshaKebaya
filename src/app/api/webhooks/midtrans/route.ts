import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { sendPaymentSuccessEmail } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrderStatus } from "@/types/database";
import type { MidtransWebhookPayload } from "@/types/midtrans";

function mapMidtransStatus(
  transactionStatus: MidtransWebhookPayload["transaction_status"],
  fraudStatus?: string
): OrderStatus | null {
  if (transactionStatus === "settlement") {
    return "paid";
  }
  if (transactionStatus === "capture") {
    if (!fraudStatus || fraudStatus === "accept") {
      return "paid";
    }
    return "pending";
  }
  if (
    transactionStatus === "expire" ||
    transactionStatus === "cancel" ||
    transactionStatus === "deny"
  ) {
    return "cancelled";
  }
  if (
    transactionStatus === "refund" ||
    transactionStatus === "partial_refund"
  ) {
    return "refunded";
  }
  if (transactionStatus === "pending") {
    return "pending";
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    const signatureSecret =
      process.env.MIDTRANS_SIGNATURE_KEY || serverKey || "";

    if (!serverKey) {
      return NextResponse.json(
        { error: "MIDTRANS_SERVER_KEY belum dikonfigurasi." },
        { status: 500 }
      );
    }

    const payload = (await req.json()) as MidtransWebhookPayload;

    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
      transaction_id,
    } = payload;

    if (!order_id || !status_code || !gross_amount || !signature_key) {
      return NextResponse.json(
        { error: "Payload webhook Midtrans tidak lengkap." },
        { status: 400 }
      );
    }

    const expectedWithServerKey = crypto
      .createHash("sha512")
      .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
      .digest("hex");

    const expectedWithSignatureKey = crypto
      .createHash("sha512")
      .update(`${order_id}${status_code}${gross_amount}${signatureSecret}`)
      .digest("hex");

    const isValid =
      signature_key === expectedWithServerKey ||
      signature_key === expectedWithSignatureKey;

    if (!isValid) {
      return NextResponse.json(
        { error: "Signature key tidak valid." },
        { status: 403 }
      );
    }

    const mappedStatus = mapMidtransStatus(transaction_status, fraud_status);
    if (!mappedStatus) {
      return NextResponse.json({ received: true, ignored: true });
    }

    const admin = createAdminClient();
    const updateData: Record<string, unknown> = {
      status: mappedStatus,
      midtrans_transaction_id: transaction_id ?? undefined,
      updated_at: new Date().toISOString(),
    };

    if (mappedStatus === "paid") {
      updateData.paid_at = new Date().toISOString();
    }

    const { data: updatedOrder, error } = await admin
      .from("orders")
      .update(updateData)
      .or(`midtrans_order_id.eq.${order_id},order_number.eq.${order_id}`)
      .select(
        "id, order_number, customer_name, customer_email, total_amount, payment_method"
      )
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: `Gagal memperbarui status pesanan: ${error.message}` },
        { status: 500 }
      );
    }

    if (mappedStatus === "paid" && updatedOrder?.customer_email) {
      try {
        await sendPaymentSuccessEmail({
          to: updatedOrder.customer_email,
          customerName: updatedOrder.customer_name,
          orderId: updatedOrder.id,
          orderNumber: updatedOrder.order_number,
          totalAmount: updatedOrder.total_amount,
          paymentMethod: updatedOrder.payment_method,
        });
      } catch (emailErr) {
        console.error(
          "[POST /api/webhooks/midtrans] Gagal kirim email pembayaran:",
          emailErr
        );
      }
    }

    return NextResponse.json({
      received: true,
      order_id,
      status: mappedStatus,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses webhook Midtrans." },
      { status: 400 }
    );
  }
}
