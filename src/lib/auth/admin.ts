import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export interface AdminProfile {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: string | null;
  avatar_url?: string | null;
}

export async function requireAdmin() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (!user) {
    console.log("[requireAdmin] No authenticated user, redirecting to /login", {
      authError,
    });
    redirect("/login?next=/admin");
  }

  // Gunakan admin client agar pembacaan role tidak terblokir RLS
  const admin = createAdminClient();
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id, full_name, phone, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || profile.role !== "admin") {
    console.log("[requireAdmin] Redirecting to /", {
      userId: user.id,
      email: user.email,
      profile,
      profileError,
    });
    redirect("/");
  }

  return {
    user,
    profile: profile as AdminProfile,
  };
}

export async function requireAdminApi() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const admin = createAdminClient();
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id, full_name, phone, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || profile.role !== "admin") {
    console.log("[requireAdminApi] Forbidden", {
      userId: user.id,
      email: user.email,
      profile,
      profileError,
    });
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return {
    ok: true as const,
    user,
    profile: profile as AdminProfile,
  };
}
