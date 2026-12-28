import { NextRequest, NextResponse } from "next/server";
import { sendOrderCreatedEmail } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  MidtransChargeRequest,
  MidtransChargeResponse,
} from "@/types/midtrans";

interface CreateOrderItemInput {
  id: string;
  name: string;
  price: number;
  quantity: number;
  size?: string | null;
  color?: string | null;
  sku?: string | null;
}

type SupportedPaymentMethod =
  | "qris"
  | "gopay"
  | "shopeepay"
  | "bca_va"
  | "mandiri_va"
  | "bni_va"
  | "bri_va"
  | "permata_va"
  | "QRIS"
  | "SEABANK"
  | (string & {});

interface CreateOrderBody {
  items: CreateOrderItemInput[];
  address: {
    recipient_name: string;
    phone: string;
    full_address: string;
    city: string;
    province: string;
    postal_code: string;
  };
  shipping: {
    courier_code?: string;
    courier_name: string;
    courier_service?: string;
    service_name: string;
    price: number;
  };
  payment_method: SupportedPaymentMethod;
  voucher_code?: string | null;
  discount_amount?: number;
  notes?: string | null;
}

function buildMidtransPaymentPayload(
  method: SupportedPaymentMethod,
  callbackUrl?: string
): Partial<MidtransChargeRequest> & {
  payment_type: MidtransChargeRequest["payment_type"];
} {
  const normalized = method.trim().toLowerCase();
  switch (normalized) {
    case "qris":
      return {
        payment_type: "qris",
        qris: { acquirer: "gopay" },
      };
    case "gopay":
      return {
        payment_type: "gopay",
        ...(callbackUrl
          ? { gopay: { enable_callback: true, callback_url: callbackUrl } }
          : {}),
      };
    case "shopeepay":
      return {
        payment_type: "shopeepay",
        ...(callbackUrl ? { shopeepay: { callback_url: callbackUrl } } : {}),
      };
    case "bca_va":
    case "seabank":
      return {
        payment_type: "bank_transfer",
        bank_transfer: { bank: "bca" },
      };
    case "bni_va":
      return {
        payment_type: "bank_transfer",
        bank_transfer: { bank: "bni" },
      };
    case "bri_va":
      return {
        payment_type: "bank_transfer",
        bank_transfer: { bank: "bri" },
      };
    case "permata_va":
      return {
        payment_type: "permata",
      };
    case "mandiri_va":
      return {
        payment_type: "echannel",
        echannel: {
          bill_info1: "Payment:",
          bill_info2: "Keysha Kebaya",
        },
      };
    default:
      return {
        payment_type: "qris",
        qris: { acquirer: "gopay" },
      };
  }
}

const SUPPORTED_PAYMENT_CODES = new Set([
  "qris",
  "gopay",
  "shopeepay",
  "bca_va",
  "mandiri_va",
  "bni_va",
  "bri_va",
  "permata_va",
  "seabank",
]);

function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `KK-${y}${m}${d}-${rand}`;
}

export async function POST(req: NextRequest) {
  try {
    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    if (!serverKey) {
      return NextResponse.json(
        { error: "MIDTRANS_SERVER_KEY belum dikonfigurasi di server." },
        { status: 500 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu untuk membuat pesanan." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as CreateOrderBody;

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "Keranjang belanja kosong." },
        { status: 400 }
      );
    }

    if (!body.address || !body.shipping || !body.payment_method) {
      return NextResponse.json(
        { error: "Data alamat, pengiriman, atau pembayaran belum lengkap." },
        { status: 400 }
      );
    }

    const recipientName = String(body.address.recipient_name ?? "").trim();
    const recipientPhone = String(body.address.phone ?? "").trim();
    const fullAddress = String(body.address.full_address ?? "").trim();
    const city = String(body.address.city ?? "").trim();
    const province = String(body.address.province ?? "").trim();
    const postalCode = String(body.address.postal_code ?? "").trim();

    if (
      !recipientName ||
      !recipientPhone ||
      !fullAddress ||
      !city ||
      !province
    ) {
      return NextResponse.json(
        {
          error:
            "Nama penerima, nomor HP, alamat lengkap, kota, dan provinsi wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (!/^\d{5}$/.test(postalCode)) {
      return NextResponse.json(
        { error: "Kode pos pengiriman harus terdiri dari 5 digit angka." },
        { status: 400 }
      );
    }

    const subtotal = body.items.reduce(
      (sum, item) => sum + Math.round(item.price) * Math.max(1, item.quantity),
      0
    );
    const shippingCost = Math.max(0, Math.round(body.shipping.price));
    const rawDiscount = Number(body.discount_amount ?? 0);
    const discountAmount = Number.isFinite(rawDiscount)
      ? Math.max(0, Math.min(Math.round(rawDiscount), subtotal))
      : 0;
    const totalAmount = Math.max(1, subtotal - discountAmount + shippingCost);

    const normalizedPaymentMethod = String(body.payment_method)
      .trim()
      .toLowerCase();

    if (!SUPPORTED_PAYMENT_CODES.has(normalizedPaymentMethod)) {
      return NextResponse.json(
        { error: "Metode pembayaran yang dipilih tidak dikenali." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Validasi metode pembayaran terhadap tabel payment_methods di Supabase
    const { data: pmRow, error: pmError } = await admin
      .from("payment_methods")
      .select("code, is_active")
      .ilike("code", normalizedPaymentMethod)
      .maybeSingle();

    if (pmError) {
      console.error(
        "[POST /api/orders/create] Gagal memvalidasi payment_methods:",
        pmError
      );
      return NextResponse.json(
        { error: "Gagal memvalidasi metode pembayaran." },
        { status: 500 }
      );
    }

    if (!pmRow || pmRow.is_active !== true) {
      return NextResponse.json(
        {
          error:
            "Metode pembayaran sedang tidak tersedia. Silakan pilih metode pembayaran lain.",
        },
        { status: 400 }
      );
    }

    const orderNumber = generateOrderNumber();
    const midtransOrderId = orderNumber;
    const defaultExpiresAt = new Date(
      Date.now() + 24 * 60 * 60 * 1000
    ).toISOString();

    // 1. Buat record order status pending di Supabase
    const { data: orderRow, error: orderError } = await admin
      .from("orders")
      .insert({
        user_id: user.id,
        order_number: orderNumber,
        customer_name: body.address.recipient_name,
        customer_email: user.email ?? null,
        customer_phone: body.address.phone,
        shipping_address: body.address.full_address,
        shipping_city: body.address.city,
        shipping_province: body.address.province,
        shipping_postal_code: body.address.postal_code,
        shipping_courier:
          body.shipping.courier_code || body.shipping.courier_name,
        shipping_service:
          body.shipping.courier_service || body.shipping.service_name,
        shipping_cost: shippingCost,
        subtotal,
        discount_amount: discountAmount,
        total_amount: totalAmount,
        voucher_code: body.voucher_code ?? null,
        status: "pending",
        payment_method: normalizedPaymentMethod,
        midtrans_order_id: midtransOrderId,
        expires_at: defaultExpiresAt,
        notes: body.notes ?? null,
      })
      .select("id, order_number")
      .single();

    if (orderError || !orderRow) {
      return NextResponse.json(
        { error: `Gagal membuat pesanan: ${orderError?.message ?? "Unknown"}` },
        { status: 500 }
      );
    }

    // 2. Simpan order_items
    const itemsPayload = body.items.map((item) => ({
      order_id: orderRow.id,
      product_id: item.id,
      product_name: item.name,
      product_sku: item.sku ?? item.id.slice(0, 8).toUpperCase(),
      size: item.size ?? null,
      color: item.color ?? null,
      quantity: Math.max(1, item.quantity),
      unit_price: Math.round(item.price),
      subtotal: Math.round(item.price) * Math.max(1, item.quantity),
    }));

    const { error: itemsError } = await admin
      .from("order_items")
      .insert(itemsPayload);

    if (itemsError) {
      return NextResponse.json(
        { error: `Gagal menyimpan item pesanan: ${itemsError.message}` },
        { status: 500 }
      );
    }

    // 3. Charge ke Midtrans Core API
    const isProduction =
      String(process.env.MIDTRANS_IS_PRODUCTION ?? "").trim().toLowerCase() ===
      "true";
    const midtransBaseUrl = isProduction
      ? "https://api.midtrans.com/v2"
      : "https://api.sandbox.midtrans.com/v2";
    const midtransChargeUrl = `${midtransBaseUrl}/charge`;

    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL || "https://keyshakebaya.shop"
    ).replace(/\/+$/, "");
    const callbackUrl = `${appUrl}/pesanan/${orderRow.id}/bayar`;
    const paymentPayload = buildMidtransPaymentPayload(
      normalizedPaymentMethod,
      callbackUrl
    );
    const chargePayload: MidtransChargeRequest = {
      ...paymentPayload,
      transaction_details: {
        order_id: midtransOrderId,
        gross_amount: totalAmount,
      },
      customer_details: {
        first_name: body.address.recipient_name,
        email: user.email ?? undefined,
        phone: body.address.phone,
      },
      custom_expiry: {
        expiry_duration: 24,
        unit: "hour",
      },
    };

    const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;

    const midtransRes = await fetch(midtransChargeUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: authHeader,
      },
      body: JSON.stringify(chargePayload),
    });

    const chargeData = (await midtransRes.json()) as MidtransChargeResponse;

    if (!midtransRes.ok || !chargeData.status_code?.startsWith("2")) {
      console.error("[POST /api/orders/create] Midtrans gagal:", {
        isProduction,
        url: midtransChargeUrl,
        httpStatus: midtransRes.status,
        chargeData,
      });
      return NextResponse.json(
        {
          error:
            chargeData.status_message ||
            "Gagal membuat transaksi ke Midtrans.",
          orderId: orderRow.id,
        },
        { status: 502 }
      );
    }

    const actions = Array.isArray(chargeData.actions) ? chargeData.actions : [];
    const qrAction = actions.find(
      (action) => action.name === "generate-qr-code"
    );
    const redirectAction = actions.find(
      (action) =>
        action.name === "deeplink-redirect" ||
        action.name === "redirect" ||
        action.name === "mobile_web_checkout_url" ||
        action.name === "desktop_web_checkout_url"
    );
    const qrUrl = qrAction?.url ?? null;
    const paymentUrl = redirectAction?.url ?? null;
    const vaNumber =
      normalizedPaymentMethod === "mandiri_va" &&
      chargeData.biller_code &&
      chargeData.bill_key
        ? `${chargeData.biller_code}:${chargeData.bill_key}`
        : (chargeData.va_numbers?.[0]?.va_number ??
          chargeData.permata_va_number ??
          null);
    const expiresAt = chargeData.expiry_time
      ? new Date(chargeData.expiry_time.replace(" ", "T") + "+07:00").toISOString()
      : defaultExpiresAt;

    // 4. Update order dengan data pembayaran Midtrans
    const { error: updateError } = await admin
      .from("orders")
      .update({
        midtrans_transaction_id: chargeData.transaction_id ?? null,
        midtrans_order_id: chargeData.order_id ?? midtransOrderId,
        va_number: vaNumber,
        qr_url: qrUrl,
        payment_url: paymentUrl,
        expires_at: expiresAt,
      })
      .eq("id", orderRow.id);

    if (updateError) {
      console.error("[POST /api/orders/create] Update Midtrans fields failed:", updateError);
      return NextResponse.json(
        {
          error: `Transaksi Midtrans berhasil dibuat, tetapi gagal menyimpan detail pembayaran: ${updateError.message}`,
          orderId: orderRow.id,
        },
        { status: 500 }
      );
    }

    // 5. Kirim email notifikasi order dibuat (non-blocking)
    if (user.email) {
      try {
        await sendOrderCreatedEmail({
          to: user.email,
          customerName: body.address.recipient_name,
          orderId: orderRow.id,
          orderNumber: orderRow.order_number,
          items: body.items.map((item) => ({
            name: item.name,
            quantity: Math.max(1, item.quantity),
            price: Math.round(item.price),
          })),
          subtotal,
          shippingCost,
          discountAmount,
          totalAmount,
          paymentMethod: normalizedPaymentMethod,
        });
      } catch (emailErr) {
        console.error(
          "[POST /api/orders/create] Gagal kirim email order:",
          emailErr
        );
      }
    }

    return NextResponse.json({
      orderId: orderRow.id,
      orderNumber: orderRow.order_number,
      va_number: vaNumber,
      qr_url: qrUrl,
      payment_url: paymentUrl,
      expires_at: expiresAt,
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses pesanan." },
      { status: 500 }
    );
  }
}
