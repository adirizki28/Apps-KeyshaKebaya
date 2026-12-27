import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("banners")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ banners: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      alt_text?: string;
      image_url?: string;
      link_url?: string | null;
      sort_order?: number;
      is_active?: boolean;
    };

    const title = String(body.alt_text ?? "").trim();
    const imageUrl = String(body.image_url ?? "").trim();

    if (!title) {
      return NextResponse.json(
        { error: "Judul Banner Promo wajib diisi." },
        { status: 400 }
      );
    }

    if (!imageUrl) {
      return NextResponse.json(
        { error: "Gambar banner wajib diunggah." },
        { status: 400 }
      );
    }

    const sortOrder = Number(body.sort_order ?? 1);
    const normalizedSortOrder = Number.isFinite(sortOrder)
      ? Math.max(1, Math.min(3, Math.round(sortOrder)))
      : 1;

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("banners")
      .insert({
        alt_text: title,
        image_url: imageUrl,
        link_url: body.link_url?.trim() || null,
        sort_order: normalizedSortOrder,
        is_active: body.is_active ?? true,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Gagal menyimpan banner promo." },
        { status: 500 }
      );
    }

    return NextResponse.json({ banner: data }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/admin/banners] Error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menambahkan banner." },
      { status: 500 }
    );
  }
}
