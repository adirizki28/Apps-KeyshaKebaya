import { NextRequest, NextResponse } from "next/server";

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

function formatEstimatedArrival(minDays: number, maxDays: number): string {
  const formatter = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const now = new Date();
  const startDate = new Date(now);
  startDate.setDate(now.getDate() + minDays);
  const endDate = new Date(now);
  endDate.setDate(now.getDate() + maxDays);

  const startDay = startDate.getDate();
  const endFormatted = formatter.format(endDate);

  if (
    startDate.getMonth() === endDate.getMonth() &&
    startDate.getFullYear() === endDate.getFullYear()
  ) {
    return `Estimasi Tiba ${startDay}-${endFormatted}`;
  }

  return `Estimasi Tiba ${formatter.format(startDate)} - ${endFormatted}`;
}

function buildMockRates(
  postalCode: string,
  weightGrams: number
): ShippingRateOption[] {
  const kgMultiplier = Math.max(1, Math.ceil(weightGrams / 1000));
  const isJava = /^[1-6]/.test(postalCode);
  const baseJnt = isJava ? 18000 : 28000;
  const baseJne = isJava ? 18000 : 30000;

  return [
    {
      courier_code: "jnt",
      courier_name: "J&T Express",
      service_code: "ez",
      service_name: "EZ",
      description: "Pengiriman reguler J&T Express",
      estimated_days: isJava ? "2-4 hari" : "4-7 hari",
      estimated_arrival_text: isJava
        ? formatEstimatedArrival(2, 4)
        : formatEstimatedArrival(4, 7),
      price: baseJnt * kgMultiplier,
    },
    {
      courier_code: "jne",
      courier_name: "JNE",
      service_code: "reg",
      service_name: "REG",
      description: "Layanan reguler JNE Express",
      estimated_days: isJava ? "2-4 hari" : "4-7 hari",
      estimated_arrival_text: isJava
        ? formatEstimatedArrival(2, 4)
        : formatEstimatedArrival(4, 7),
      price: baseJne * kgMultiplier,
    },
  ];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      postal_code?: string;
      weight_grams?: number;
    };

    const postalCode = String(body.postal_code ?? "").trim();
    const weightGrams = Math.max(100, Number(body.weight_grams ?? 300) || 300);

    if (!postalCode) {
      return NextResponse.json(
        { error: "postal_code wajib diisi" },
        { status: 400 }
      );
    }

    // Struktur response siap diganti langsung ke Biteship API (POST /v1/rates/couriers)
    const pricing = buildMockRates(postalCode, weightGrams);

    return NextResponse.json({
      success: true,
      origin_postal_code: process.env.BITESHIP_ORIGIN_POSTAL_CODE ?? "43187",
      destination_postal_code: postalCode,
      weight_grams: weightGrams,
      pricing,
      source: "mock",
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses permintaan ongkir" },
      { status: 400 }
    );
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const postalCode = (searchParams.get("postal_code") ?? "").trim();
  const weightGrams = Math.max(
    100,
    Number(searchParams.get("weight_grams") ?? 300) || 300
  );

  if (!postalCode) {
    return NextResponse.json(
      { error: "postal_code wajib diisi" },
      { status: 400 }
    );
  }

  const pricing = buildMockRates(postalCode, weightGrams);

  return NextResponse.json({
    success: true,
    origin_postal_code: process.env.BITESHIP_ORIGIN_POSTAL_CODE ?? "43187",
    destination_postal_code: postalCode,
    weight_grams: weightGrams,
    pricing,
    source: "mock",
  });
}
