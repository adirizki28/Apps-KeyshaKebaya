import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ role: null }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    return NextResponse.json({
      role: profile?.role ?? "customer",
    });
  } catch (err) {
    console.error("[GET /api/auth/role] Error:", err);
    return NextResponse.json({ role: "customer" }, { status: 500 });
  }
}
