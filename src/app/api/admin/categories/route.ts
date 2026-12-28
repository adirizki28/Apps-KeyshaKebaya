import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("categories")
      .select("id, name, slug, sort_order, is_active, created_at")
      .order("name", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ categories: data ?? [] });
  } catch (err) {
    console.error("[GET /api/admin/categories] Error:", err);
    return NextResponse.json(
      { error: "Gagal memuat daftar kategori." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as { name?: string };
    const name = String(body.name ?? "").trim();

    if (!name) {
      return NextResponse.json(
        { error: "Nama kategori wajib diisi." },
        { status: 400 }
      );
    }

    const slug = toSlug(name);
    if (!slug) {
      return NextResponse.json(
        { error: "Nama kategori tidak valid." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Cek duplikat berdasarkan slug atau nama (case-insensitive) tanpa interpolasi .or()
    const [bySlug, byName] = await Promise.all([
      admin.from("categories").select("id").eq("slug", slug).maybeSingle(),
      admin.from("categories").select("id").ilike("name", name).maybeSingle(),
    ]);

    if (bySlug.data || byName.data) {
      return NextResponse.json(
        { error: "Kategori tersebut sudah ada." },
        { status: 400 }
      );
    }

    const { data, error } = await admin
      .from("categories")
      .insert({
        name,
        slug,
        sort_order: 99,
        is_active: true,
      })
      .select("id, name, slug, sort_order, is_active, created_at")
      .single();

    if (error) {
      const msg = error.message.toLowerCase();
      if (error.code === "23505" || msg.includes("duplicate") || msg.includes("unique")) {
        return NextResponse.json(
          { error: "Kategori tersebut sudah ada." },
          { status: 400 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ category: data }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/admin/categories] Error:", err);
    return NextResponse.json(
      { error: "Gagal menambahkan kategori baru." },
      { status: 500 }
    );
  }
}
