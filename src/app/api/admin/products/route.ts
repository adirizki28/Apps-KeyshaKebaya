import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateSku } from "@/lib/utils";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      category?: string;
      color?: string;
      motif_code?: string;
      sku?: string;
      name?: string;
      size?: string;
      price?: number;
      weight_grams?: number;
      stock?: number;
      description?: string;
      images?: string[];
      is_active?: boolean;
    };

    const category = String(body.category ?? "").trim();
    const color = String(body.color ?? "").trim();
    const motifCode = String(body.motif_code ?? "").trim();

    if (!category || !color || !motifCode) {
      return NextResponse.json(
        { error: "Kategori, Warna, dan Kode Motif wajib diisi." },
        { status: 400 }
      );
    }

    const price = Math.max(0, Math.round(Number(body.price ?? 0)));
    if (!price) {
      return NextResponse.json(
        { error: "Harga produk wajib diisi dan lebih dari 0." },
        { status: 400 }
      );
    }

    const stock = Math.max(0, Math.round(Number(body.stock ?? 0)));
    const weightGrams = Math.max(
      100,
      Math.round(Number(body.weight_grams ?? 350))
    );
    const sku =
      body.sku?.trim() || generateSku(category, color, motifCode);
    const name =
      body.name?.trim() || `${category} - ${color} - ${motifCode}`;
    const size = body.size?.trim() || "1 Panel (1,5×2,5m)";
    const baseSlug = slugify(`${category} ${color} ${motifCode}`);
    const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
    const images = Array.isArray(body.images)
      ? body.images.filter((url) => typeof url === "string" && url.trim())
      : [];

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("products")
      .insert({
        name,
        slug,
        description: body.description?.trim() || null,
        price,
        category,
        color,
        motif_code: motifCode,
        sku,
        stock,
        weight_grams: weightGrams,
        sizes: [size],
        images,
        is_active: body.is_active ?? true,
        is_popular: false,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Gagal menyimpan produk." },
        { status: 500 }
      );
    }

    return NextResponse.json({ id: data.id, product: data }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/admin/products] Error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menambahkan produk." },
      { status: 500 }
    );
  }
}
