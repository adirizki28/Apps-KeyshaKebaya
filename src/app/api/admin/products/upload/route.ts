import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { validateImageUpload } from "@/lib/upload-validation";

const BUCKET_NAME = process.env.SUPABASE_STORAGE_BUCKET || "products";
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
        { status: 400 }
      );
    }

    const validation = validateImageUpload(file, MAX_FILE_SIZE_BYTES, "5 MB");
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const fileName = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${validation.extension}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const admin = createAdminClient();
    const { error: uploadError } = await admin.storage
      .from(BUCKET_NAME)
      .upload(fileName, bytes, {
        contentType: validation.contentType,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Gagal upload ke storage (${BUCKET_NAME}): ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: publicData } = admin.storage
      .from(BUCKET_NAME)
      .getPublicUrl(fileName);

    return NextResponse.json({ url: publicData.publicUrl });
  } catch (err) {
    console.error("[POST /api/admin/products/upload] Error:", err);
    return NextResponse.json(
      { error: "Gagal mengunggah foto produk." },
      { status: 500 }
    );
  }
}
