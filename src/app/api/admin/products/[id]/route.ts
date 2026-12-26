import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateSku } from "@/lib/utils";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json(
      { error: "Produk tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json({ product: data });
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
      category?: string;
      color?: string;
      motif_code?: string;
      sku?: string;
      name?: string;
      size?: string;
      price?: number;
      weight_grams?: number;
      stock?: number;
      description?: string | null;
      images?: string[];
      is_active?: boolean;
    };

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (body.category !== undefined) updatePayload.category = body.category.trim();
    if (body.color !== undefined) updatePayload.color = body.color.trim();
    if (body.motif_code !== undefined)
      updatePayload.motif_code = body.motif_code.trim();
    if (body.sku !== undefined) updatePayload.sku = body.sku.trim();
    if (body.name !== undefined) updatePayload.name = body.name.trim();
    if (body.size !== undefined) updatePayload.sizes = [body.size.trim()];
    if (body.price !== undefined)
      updatePayload.price = Math.max(0, Math.round(Number(body.price)));
    if (body.weight_grams !== undefined)
      updatePayload.weight_grams = Math.max(
        100,
        Math.round(Number(body.weight_grams))
      );
    if (body.stock !== undefined)
      updatePayload.stock = Math.max(0, Math.round(Number(body.stock)));
    if (body.description !== undefined)
      updatePayload.description = body.description?.trim() || null;
    if (Array.isArray(body.images))
      updatePayload.images = body.images.filter(
        (u) => typeof u === "string" && u.trim()
      );
    if (body.is_active !== undefined)
      updatePayload.is_active = Boolean(body.is_active);

    if (
      body.category &&
      body.color &&
      body.motif_code &&
      !body.sku
    ) {
      updatePayload.sku = generateSku(
        body.category,
        body.color,
        body.motif_code
      );
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("products")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json(
        { error: "Produk tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ product: data });
  } catch (err) {
    console.error("[PATCH /api/admin/products/[id]] Error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui produk." },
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

    const { error } = await admin.from("products").delete().eq("id", id);

    if (error) {
      const msg = error.message.toLowerCase();
      if (
        error.code === "23503" ||
        msg.includes("foreign key") ||
        msg.includes("order_items")
      ) {
        return NextResponse.json(
          {
            error:
              "Produk sudah ada di riwayat pesanan dan tidak dapat dihapus. Nonaktifkan atau tandai stok habis sebagai gantinya.",
          },
          { status: 400 }
        );
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/admin/products/[id]] Error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus produk." },
      { status: 500 }
    );
  }
}
