import { NextRequest, NextResponse } from "next/server";
import { getResolvedStoreSettings } from "@/lib/store-settings-server";
import type {
  BiteshipPricingItem,
  BiteshipRatesRequest,
  BiteshipRatesResponse,
} from "@/types/biteship";

export interface ShippingRateOption {
  courier_code: string;
  courier_name: string;
  service_code: string;
  service_name: string;
  description: string;
  estimated_days: string;
  estimated_arrival_text: string;
  price: number;
}

interface IncomingItem {
  name?: string;
  description?: string;
  value?: number;
  price?: number;
  weight?: number;
  weight_grams?: number;
  quantity?: number;
}

const DEFAULT_ORIGIN_POSTAL_CODE = 43187;
const DEFAULT_WEIGHT_GRAMS_PER_PANEL = 350;
const BITESHIP_RATES_URL = "https://api.biteship.com/v1/rates/couriers";

// Lightweight in-memory rate limit per IP (maks 30 request / 60 detik)
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    // Cleanup sederhana agar Map tidak tumbuh tanpa batas
    if (rateLimitMap.size > 500) {
      for (const [key, val] of rateLimitMap.entries()) {
        if (now > val.resetAt) rateLimitMap.delete(key);
      }
    }
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }

  entry.count += 1;
  return true;
}

function normalizeApiKey(raw: string): string {
  return raw.replace(/^Bearer\s+/i, "").trim();
}

function translateDuration(raw: string): string {
  return raw
    .replace(/\bdays\b/gi, "hari")
    .replace(/\bday\b/gi, "hari")
    .replace(/\bhours\b/gi, "jam")
    .replace(/\bhour\b/gi, "jam")
    .trim();
}

function formatEstimatedText(item: BiteshipPricingItem): string {
  if (item.duration) {
    return `Estimasi ${translateDuration(item.duration)}`;
  }
  if (item.shipment_duration_range) {
    const unit = item.shipment_duration_unit === "hours" ? "jam" : "hari";
    return `Estimasi ${item.shipment_duration_range} ${unit}`;
  }
  return "Estimasi mengikuti kurir";
}

function mapBiteshipPricing(pricing: BiteshipPricingItem[]): ShippingRateOption[] {
  return pricing
    .filter((item) => Number.isFinite(Number(item.price)) && Number(item.price) > 0)
    .map((item) => ({
      courier_code: item.courier_code,
      courier_name: item.courier_name,
      service_code: item.courier_service_code,
      service_name: item.courier_service_name,
      description:
        item.description ?? `${item.courier_name} ${item.courier_service_name}`,
      estimated_days: item.duration
        ? translateDuration(item.duration)
        : (item.shipment_duration_range ?? "-"),
      estimated_arrival_text: formatEstimatedText(item),
      price: Math.round(Number(item.price)),
    }))
    .sort((a, b) => a.price - b.price);
}

const FRIENDLY_POSTAL_ERROR =
  "Tarif ongkir belum tersedia. Pastikan kode pos tujuan sudah benar dan sesuai wilayah.";
const FRIENDLY_SERVER_ERROR =
  "Sistem pengiriman sedang mengalami gangguan. Silakan coba beberapa saat lagi atau hubungi admin.";

function resolveFriendlyBiteshipError(
  status: number,
  message?: string | null
): string {
  const lower = (message ?? "").toLowerCase();
  if (
    status === 401 ||
    status === 403 ||
    status >= 500 ||
    lower.includes("api key") ||
    lower.includes("unauthorized") ||
    lower.includes("forbidden") ||
    lower.includes("token") ||
    lower.includes("authentication")
  ) {
    return FRIENDLY_SERVER_ERROR;
  }

  return FRIENDLY_POSTAL_ERROR;
}

export async function POST(req: NextRequest) {
  let originPostalCodeForLog = String(DEFAULT_ORIGIN_POSTAL_CODE);
  let destPostalCodeForLog = "";

  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown";

  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      {
        error:
          "Terlalu banyak permintaan cek ongkir. Silakan tunggu sebentar lalu coba lagi.",
      },
      { status: 429 }
    );
  }

  try {
    const rawApiKey = process.env.BITESHIP_API_KEY;
    if (!rawApiKey) {
      console.error("[POST /api/shipping/rates] BITESHIP_API_KEY belum diset.", {
        origin_postal_code: originPostalCodeForLog,
      });
      return NextResponse.json(
        { error: FRIENDLY_SERVER_ERROR },
        { status: 500 }
      );
    }

    const body = (await req.json()) as {
      destination_postal_code?: string | number;
      postal_code?: string | number;
      weight_grams?: number;
      items?: IncomingItem[];
    };

    const destRaw = String(
      body.destination_postal_code ?? body.postal_code ?? ""
    )
      .replace(/\D/g, "")
      .trim();
    destPostalCodeForLog = destRaw;

    if (!/^\d{5}$/.test(destRaw)) {
      console.error("[POST /api/shipping/rates] Kode pos tujuan tidak valid.", {
        destination_postal_code: body.destination_postal_code ?? body.postal_code,
      });
      return NextResponse.json(
        { error: FRIENDLY_POSTAL_ERROR },
        { status: 400 }
      );
    }

    const storeSettings = await getResolvedStoreSettings();
    const originRaw = String(storeSettings.origin_postal_code).replace(
      /\D/g,
      ""
    );

    const originPostalCode =
      Number(originRaw) || DEFAULT_ORIGIN_POSTAL_CODE;
    originPostalCodeForLog = String(originPostalCode);
    const destinationPostalCode = Number(destRaw);

    let normalizedItems: BiteshipRatesRequest["items"];

    if (Array.isArray(body.items) && body.items.length > 0) {
      normalizedItems = [];
      for (const item of body.items) {
        const rawValue = item.value ?? item.price;
        const valueNum = Number(rawValue);
        if (rawValue !== undefined && (!Number.isFinite(valueNum) || valueNum <= 0)) {
          return NextResponse.json(
            { error: "Harga produk pada permintaan ongkir tidak valid." },
            { status: 400 }
          );
        }

        const rawWeight = item.weight ?? item.weight_grams;
        const weightNum = Number(rawWeight);
        if (rawWeight !== undefined && (!Number.isFinite(weightNum) || weightNum <= 0)) {
          return NextResponse.json(
            { error: "Berat produk pada permintaan ongkir tidak valid." },
            { status: 400 }
          );
        }

        const rawQty = item.quantity;
        const qtyNum = Number(rawQty);
        if (rawQty !== undefined && (!Number.isFinite(qtyNum) || qtyNum <= 0)) {
          return NextResponse.json(
            { error: "Jumlah produk pada permintaan ongkir tidak valid." },
            { status: 400 }
          );
        }

        normalizedItems.push({
          name: item.name?.trim() || "Kain Kebaya",
          description: item.description?.trim() || "1 Panel (1,5x2,5m)",
          value: Math.round(rawValue !== undefined ? valueNum : 190000),
          weight: Math.round(
            rawWeight !== undefined ? weightNum : DEFAULT_WEIGHT_GRAMS_PER_PANEL
          ),
          quantity: Math.round(rawQty !== undefined ? qtyNum : 1),
        });
      }
    } else {
      const rawBodyWeight = body.weight_grams;
      const bodyWeightNum = Number(rawBodyWeight);
      if (
        rawBodyWeight !== undefined &&
        (!Number.isFinite(bodyWeightNum) || bodyWeightNum <= 0)
      ) {
        return NextResponse.json(
          { error: "Berat paket pada permintaan ongkir tidak valid." },
          { status: 400 }
        );
      }

      normalizedItems = [
        {
          name: "Kain Kebaya",
          description: "1 Panel (1,5x2,5m)",
          value: 190000,
          weight: Math.round(
            rawBodyWeight !== undefined
              ? bodyWeightNum
              : DEFAULT_WEIGHT_GRAMS_PER_PANEL
          ),
          quantity: 1,
        },
      ];
    }

    const payload: BiteshipRatesRequest = {
      origin_postal_code: originPostalCode,
      destination_postal_code: destinationPostalCode,
      couriers: "jnt,jne",
      items: normalizedItems,
    };

    const apiKey = normalizeApiKey(rawApiKey);

    const biteshipRes = await fetch(BITESHIP_RATES_URL, {
      method: "POST",
      headers: {
        Authorization: apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    const rawText = await biteshipRes.text();
    let data: BiteshipRatesResponse & { error?: string } = { success: false };
    try {
      data = JSON.parse(rawText) as BiteshipRatesResponse & { error?: string };
    } catch {
      console.error("[POST /api/shipping/rates] Biteship response bukan JSON:", {
        status: biteshipRes.status,
        body: rawText,
        origin_postal_code: originPostalCode,
        destination_postal_code: destinationPostalCode,
      });
      return NextResponse.json(
        { error: FRIENDLY_SERVER_ERROR },
        { status: 502 }
      );
    }

    if (!biteshipRes.ok || !data.success || !Array.isArray(data.pricing)) {
      console.error("[POST /api/shipping/rates] Biteship API gagal:", {
        status: biteshipRes.status,
        error_message: data.message ?? data.error ?? null,
        response_body: data,
        origin_postal_code: originPostalCode,
        destination_postal_code: destinationPostalCode,
      });
      return NextResponse.json(
        { error: resolveFriendlyBiteshipError(biteshipRes.status, data.message ?? data.error) },
        { status: biteshipRes.ok ? 400 : biteshipRes.status }
      );
    }

    const pricing = mapBiteshipPricing(data.pricing);

    if (pricing.length === 0) {
      console.error("[POST /api/shipping/rates] Daftar tarif kosong dari Biteship:", {
        status: biteshipRes.status,
        origin_postal_code: originPostalCode,
        destination_postal_code: destinationPostalCode,
      });
      return NextResponse.json(
        { error: FRIENDLY_POSTAL_ERROR },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      origin_postal_code: String(originPostalCode),
      destination_postal_code: String(destinationPostalCode),
      pricing,
      source: "biteship",
    });
  } catch (err) {
    console.error("[POST /api/shipping/rates] Unexpected error:", {
      error: err instanceof Error ? err.message : String(err),
      origin_postal_code: originPostalCodeForLog,
      destination_postal_code: destPostalCodeForLog,
    });
    return NextResponse.json(
      { error: FRIENDLY_SERVER_ERROR },
      { status: 500 }
    );
  }
}
