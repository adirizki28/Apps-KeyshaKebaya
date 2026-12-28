import { NextRequest, NextResponse } from "next/server";
import { formatFullAddress } from "@/lib/admin-customer";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Address, ProfileGender } from "@/types/database";

export async function GET() {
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

    const admin = createAdminClient();
    const [profileRes, addressRes] = await Promise.all([
      admin
        .from("profiles")
        .select("id, full_name, phone, avatar_url, birth_date, gender")
        .eq("id", user.id)
        .maybeSingle(),
      admin
        .from("addresses")
        .select(
          "full_address, village, district, city, province, postal_code, is_default, created_at"
        )
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(1),
    ]);

    if (profileRes.error) {
      console.error("[GET /api/profile] Profile error:", profileRes.error);
      return NextResponse.json(
        { error: profileRes.error.message },
        { status: 500 }
      );
    }

    const addrRow = ((addressRes.data as Address[] | null) ?? [])[0] ?? null;

    return NextResponse.json(
      {
        profile: profileRes.data ?? null,
        email: user.email ?? "",
        primary_address: addrRow ? formatFullAddress(addrRow) : null,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[GET /api/profile] Error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memuat profil." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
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

    const body = (await req.json()) as {
      full_name?: string;
      phone?: string | null;
      birth_date?: string | null;
      gender?: string | null;
    };

    const updatePayload: Record<string, unknown> = {};

    if (body.full_name !== undefined) {
      const trimmedName = String(body.full_name ?? "").trim();
      if (!trimmedName) {
        return NextResponse.json(
          { error: "Nama lengkap wajib diisi." },
          { status: 400 }
        );
      }
      updatePayload.full_name = trimmedName;
    }

    if (body.phone !== undefined) {
      updatePayload.phone = String(body.phone ?? "").trim() || null;
    }

    if (body.birth_date !== undefined) {
      const rawDate = String(body.birth_date ?? "").trim();
      if (!rawDate) {
        updatePayload.birth_date = null;
      } else if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
        return NextResponse.json(
          { error: "Format tanggal lahir tidak valid." },
          { status: 400 }
        );
      } else {
        updatePayload.birth_date = rawDate;
      }
    }

    if (body.gender !== undefined) {
      const rawGender = String(body.gender ?? "").trim().toLowerCase();
      if (!rawGender) {
        updatePayload.gender = null;
      } else if (rawGender === "female" || rawGender === "male") {
        updatePayload.gender = rawGender as ProfileGender;
      } else {
        return NextResponse.json(
          { error: "Pilihan jenis kelamin tidak valid." },
          { status: 400 }
        );
      }
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json(
        { error: "Tidak ada data yang diperbarui." },
        { status: 400 }
      );
    }

    // Gunakan admin client yang dikunci strictly ke user.id tanpa menyentuh kolom role
    const admin = createAdminClient();
    const { data: existing } = await admin
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    const query = existing
      ? admin
          .from("profiles")
          .update(updatePayload)
          .eq("id", user.id)
          .select("id, full_name, phone, avatar_url, birth_date, gender")
          .single()
      : admin
          .from("profiles")
          .insert({
            id: user.id,
            role: "customer",
            ...updatePayload,
          })
          .select("id, full_name, phone, avatar_url, birth_date, gender")
          .single();

    const { data, error } = await query;

    if (error || !data) {
      console.error("[PATCH /api/profile] Supabase error:", error);
      return NextResponse.json(
        { error: error?.message ?? "Gagal menyimpan profil." },
        { status: 500 }
      );
    }

    return NextResponse.json({ profile: data });
  } catch (err) {
    console.error("[PATCH /api/profile] Error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan profil." },
      { status: 500 }
    );
  }
}
