import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/";
  const safeNext =
    nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
  const isLocalEnv = process.env.NODE_ENV === "development";
  const redirectBase =
    !isLocalEnv && forwardedHost ? `${forwardedProto}://${forwardedHost}` : origin;

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user && !safeNext.startsWith("/lengkapi-profil")) {
        try {
          const admin = createAdminClient();
          const { data: profile } = await admin
            .from("profiles")
            .select("birth_date, gender")
            .eq("id", user.id)
            .maybeSingle();

          if (!profile || !profile.birth_date || !profile.gender) {
            return NextResponse.redirect(
              `${redirectBase}/lengkapi-profil?next=${encodeURIComponent(safeNext)}`
            );
          }
        } catch (profileErr) {
          console.error(
            "[GET /auth/callback] Gagal memeriksa kelengkapan profil:",
            profileErr
          );
        }
      }

      return NextResponse.redirect(`${redirectBase}${safeNext}`);
    }
  }

  return NextResponse.redirect(`${redirectBase}/login?error=auth_callback_failed`);
}
