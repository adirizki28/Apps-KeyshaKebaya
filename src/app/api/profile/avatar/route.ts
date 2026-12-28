import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { validateImageUpload } from "@/lib/upload-validation";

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

    const validation = validateImageUpload(file, MAX_AVATAR_BYTES, "3 MB");
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const filePath = `avatars/${user.id}-${Date.now()}.${validation.extension}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const admin = createAdminClient();
    const { error: uploadError } = await admin.storage
      .from(FALLBACK_BUCKET)
      .upload(filePath, bytes, {
        contentType: validation.contentType,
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

    const { data: updatedRows, error: updateError } = await admin
      .from("profiles")
      .update({ avatar_url: avatarUrl })
      .eq("id", user.id)
      .select("id");

    if (updateError) {
      if (updateError.code === "PGRST204" || updateError.code === "42703") {
        console.error(
          "[POST /api/profile/avatar] Kolom avatar_url belum ada di tabel profiles."
        );
        return NextResponse.json(
          { error: "Kolom avatar_url belum tersedia di database." },
          { status: 500 }
        );
      }
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 }
      );
    }

    if (!updatedRows || updatedRows.length === 0) {
      const fallbackName =
        (user.user_metadata?.full_name as string | undefined)?.trim() ||
        user.email?.split("@")[0] ||
        "Pelanggan";

      const { data: upsertedRow, error: upsertError } = await admin
        .from("profiles")
        .upsert(
          {
            id: user.id,
            full_name: fallbackName,
            role: "customer",
            avatar_url: avatarUrl,
          },
          { onConflict: "id" }
        )
        .select("id")
        .maybeSingle();

      if (upsertError || !upsertedRow) {
        console.error(
          "[POST /api/profile/avatar] Upsert profil gagal:",
          upsertError
        );
        return NextResponse.json(
          {
            error:
              upsertError?.message ??
              "Gagal menyimpan URL foto ke profil pengguna.",
          },
          { status: 500 }
        );
      }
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
