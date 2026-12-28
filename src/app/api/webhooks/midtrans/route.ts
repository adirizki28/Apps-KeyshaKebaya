import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  sendAdminNewOrderEmail,
  sendPaymentSuccessEmail,
} from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";
import { incrementVoucherUsedCount } from "@/lib/voucher-usage-server";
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

function safeCompareHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a.toLowerCase(), "utf8");
  const bufB = Buffer.from(b.toLowerCase(), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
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
      safeCompareHex(signature_key, expectedWithServerKey) ||
      safeCompareHex(signature_key, expectedWithSignatureKey);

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

    // Lookup aman tanpa interpolasi filter .or()
    let { data: existingOrder } = await admin
      .from("orders")
      .select(
        "id, order_number, status, total_amount, customer_name, customer_email, payment_method, voucher_code"
      )
      .eq("midtrans_order_id", order_id)
      .maybeSingle();

    if (!existingOrder) {
      const byOrderNumber = await admin
        .from("orders")
        .select(
          "id, order_number, status, total_amount, customer_name, customer_email, payment_method, voucher_code"
        )
        .eq("order_number", order_id)
        .maybeSingle();
      existingOrder = byOrderNumber.data;
    }

    if (!existingOrder) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    // Validasi nominal gross_amount terhadap total_amount di database
    const parsedGrossAmount = Number(gross_amount);
    const expectedTotalAmount = Number(existingOrder.total_amount);
    if (
      !Number.isFinite(parsedGrossAmount) ||
      !Number.isFinite(expectedTotalAmount) ||
      Math.round(parsedGrossAmount) !== Math.round(expectedTotalAmount)
    ) {
      console.error("[POST /api/webhooks/midtrans] Nominal mismatch:", {
        order_id,
        gross_amount,
        expectedTotalAmount,
      });
      return NextResponse.json(
        { error: "Nominal pembayaran tidak sesuai dengan total pesanan." },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();

    if (mappedStatus === "paid") {
      // Atomic conditional update: hanya transisi pending -> paid yang boleh mengubah 1 baris
      const { data: updatedOrder, error } = await admin
        .from("orders")
        .update({
          status: "paid",
          paid_at: nowIso,
          midtrans_transaction_id: transaction_id ?? undefined,
          updated_at: nowIso,
        })
        .eq("id", existingOrder.id)
        .eq("status", "pending")
        .select(
          "id, order_number, customer_name, customer_email, customer_phone, total_amount, payment_method, voucher_code, shipping_courier, shipping_service, paid_at"
        )
        .maybeSingle();

      if (error) {
        return NextResponse.json(
          { error: `Gagal memperbarui status pesanan: ${error.message}` },
          { status: 500 }
        );
      }

      if (!updatedOrder) {
        return NextResponse.json({
          received: true,
          order_id,
          status: existingOrder.status,
          idempotent: true,
        });
      }

      if (updatedOrder.voucher_code) {
        await incrementVoucherUsedCount(
          updatedOrder.voucher_code,
          "POST /api/webhooks/midtrans"
        );
      }

      if (updatedOrder.customer_email) {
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

      // Notifikasi email pesanan baru ke admin (non-blocking)
      try {
        const { data: orderItems } = await admin
          .from("order_items")
          .select("product_name, quantity, unit_price, size, color")
          .eq("order_id", updatedOrder.id);

        await sendAdminNewOrderEmail({
          orderId: updatedOrder.id,
          orderNumber: updatedOrder.order_number,
          paidAt: updatedOrder.paid_at,
          customerName: updatedOrder.customer_name,
          customerPhone: updatedOrder.customer_phone,
          items: (orderItems ?? []).map((item) => ({
            name: String(item.product_name ?? "Produk"),
            quantity: Number(item.quantity ?? 1),
            price:
              item.unit_price !== null && item.unit_price !== undefined
                ? Number(item.unit_price)
                : undefined,
            size: (item.size as string | null) ?? null,
            color: (item.color as string | null) ?? null,
          })),
          totalAmount: updatedOrder.total_amount,
          shippingCourier: updatedOrder.shipping_courier,
          shippingService: updatedOrder.shipping_service,
        });
      } catch (adminEmailErr) {
        console.error(
          "[POST /api/webhooks/midtrans] Gagal kirim email notifikasi admin:",
          adminEmailErr
        );
      }

      return NextResponse.json({
        received: true,
        order_id,
        status: "paid",
      });
    }

    if (mappedStatus === "cancelled") {
      const { data: cancelledOrder, error } = await admin
        .from("orders")
        .update({
          status: "cancelled",
          midtrans_transaction_id: transaction_id ?? undefined,
          updated_at: nowIso,
        })
        .eq("id", existingOrder.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (error) {
        return NextResponse.json(
          { error: `Gagal memperbarui status pesanan: ${error.message}` },
          { status: 500 }
        );
      }

      return NextResponse.json({
        received: true,
        order_id,
        status: cancelledOrder ? "cancelled" : existingOrder.status,
        idempotent: !cancelledOrder,
      });
    }

    if (mappedStatus === "refunded") {
      const { data: refundedOrder, error } = await admin
        .from("orders")
        .update({
          status: "refunded",
          midtrans_transaction_id: transaction_id ?? undefined,
          updated_at: nowIso,
        })
        .eq("id", existingOrder.id)
        .in("status", ["paid", "processing", "shipped", "delivered"])
        .select("id")
        .maybeSingle();

      if (error) {
        return NextResponse.json(
          { error: `Gagal memperbarui status pesanan: ${error.message}` },
          { status: 500 }
        );
      }

      return NextResponse.json({
        received: true,
        order_id,
        status: refundedOrder ? "refunded" : existingOrder.status,
        idempotent: !refundedOrder,
      });
    }

    // mappedStatus === "pending": jangan pernah menurunkan status pesanan yang sudah maju
    return NextResponse.json({
      received: true,
      order_id,
      status: existingOrder.status,
      ignored: true,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses webhook Midtrans." },
      { status: 400 }
    );
  }
}
