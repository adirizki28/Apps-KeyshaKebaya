import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("banners")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json(
      { error: "Banner tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json({ banner: data });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await req.json()) as {
      alt_text?: string | null;
      image_url?: string;
      link_url?: string | null;
      sort_order?: number;
      is_active?: boolean;
    };

    const updatePayload: Record<string, unknown> = {};

    if (body.alt_text !== undefined) {
      const title = String(body.alt_text ?? "").trim();
      if (!title) {
        return NextResponse.json(
          { error: "Judul Banner Promo wajib diisi." },
          { status: 400 }
        );
      }
      updatePayload.alt_text = title;
    }

    if (body.image_url !== undefined) {
      const imageUrl = String(body.image_url ?? "").trim();
      if (!imageUrl) {
        return NextResponse.json(
          { error: "Gambar banner wajib diunggah." },
          { status: 400 }
        );
      }
      updatePayload.image_url = imageUrl;
    }

    if (body.link_url !== undefined) {
      updatePayload.link_url = body.link_url?.trim() || null;
    }

    if (body.sort_order !== undefined) {
      const sortOrder = Number(body.sort_order);
      updatePayload.sort_order = Number.isFinite(sortOrder)
        ? Math.max(1, Math.min(3, Math.round(sortOrder)))
        : 1;
    }

    if (body.is_active !== undefined) {
      updatePayload.is_active = Boolean(body.is_active);
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json(
        { error: "Tidak ada perubahan yang dikirim." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("banners")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json(
        { error: "Banner tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ banner: data });
  } catch (err) {
    console.error("[PATCH /api/admin/banners/[id]] Error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui banner promo." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const admin = createAdminClient();
    const { error } = await admin.from("banners").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/admin/banners/[id]] Error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus banner promo." },
      { status: 500 }
    );
  }
}
