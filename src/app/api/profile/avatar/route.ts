import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const MAX_AVATAR_BYTES = 3 * 1024 * 1024; // 3MB
const FALLBACK_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "products";

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File foto tidak ditemukan." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Hanya file gambar yang diperbolehkan." },
        { status: 400 }
      );
    }

    if (file.size > MAX_AVATAR_BYTES) {
      return NextResponse.json(
        { error: "Ukuran foto maksimal 3 MB." },
        { status: 400 }
      );
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `avatars/${user.id}-${Date.now()}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const admin = createAdminClient();
    const { error: uploadError } = await admin.storage
      .from(FALLBACK_BUCKET)
      .upload(filePath, bytes, {
        contentType: file.type,
        upsert: true,
      });

    if (uploadError) {
      console.error("[POST /api/profile/avatar] Upload error:", uploadError);
      return NextResponse.json(
        { error: `Gagal mengunggah foto: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: publicData } = admin.storage
      .from(FALLBACK_BUCKET)
      .getPublicUrl(filePath);

    const avatarUrl = publicData.publicUrl;

    const { error: updateError } = await admin
      .from("profiles")
      .update({ avatar_url: avatarUrl })
      .eq("id", user.id);

    if (updateError) {
      if (updateError.code === "PGRST204" || updateError.code === "42703") {
        console.error(
          "[POST /api/profile/avatar] Kolom avatar_url belum ada di tabel profiles."
        );
        return NextResponse.json({
          avatar_url: avatarUrl,
          columnMissing: true,
        });
      }
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ avatar_url: avatarUrl });
  } catch (err) {
    console.error("[POST /api/profile/avatar] Error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengunggah foto profil." },
      { status: 500 }
    );
  }
}
