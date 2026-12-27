"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

function GoogleIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M21.8 12.23c0-.71-.06-1.4-.18-2.06H12v3.9h5.5a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.48Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.76 0 5.07-.91 6.76-2.47l-3.3-2.56c-.91.61-2.08.97-3.46.97-2.66 0-4.91-1.8-5.72-4.21H2.87v2.64A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.28 13.73a6 6 0 0 1 0-3.46V7.63H2.87a10 10 0 0 0 0 8.74l3.41-2.64Z"
      />
      <path
        fill="#EA4335"
        d="M12 6.06c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.07 3.01 14.76 2 12 2a10 10 0 0 0-9.13 5.63l3.41 2.64C7.09 7.86 9.34 6.06 12 6.06Z"
      />
    </svg>
  );
}

function mapLoginError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi salah. Silakan periksa kembali.";
  }
  if (lower.includes("email not confirmed")) {
    return "Email Anda belum diverifikasi. Silakan cek kotak masuk email Anda.";
  }
  if (lower.includes("too many requests")) {
    return "Terlalu banyak percobaan login. Silakan coba lagi beberapa saat lagi.";
  }
  return "Gagal masuk. Silakan coba lagi.";
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next") ?? "/";
  const safeNext = nextParam.startsWith("/") ? nextParam : "/";
  const callbackError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    callbackError === "auth_callback_failed"
      ? "Autentikasi gagal atau tautan sudah kedaluwarsa. Silakan login kembali."
      : null
  );

  // Jika user sudah login (mis. menekan Back), cek role lewat /api/auth/role
  useEffect(() => {
    let active = true;
    async function redirectIfAuthenticated() {
      try {
        const res = await fetch("/api/auth/role", { cache: "no-store" });
        if (!active || !res.ok) return;
        const data = (await res.json()) as { role?: string | null };
        if (!active || !data.role) return;

        if (data.role === "admin") {
          window.location.href = "/admin";
        } else {
          router.replace(safeNext || "/");
        }
      } catch {
        // Biarkan tetap di halaman login jika gagal cek role
      }
    }
    void redirectIfAuthenticated();
    return () => {
      active = false;
    };
  }, [router, safeNext]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage("Email dan kata sandi wajib diisi.");
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !authData.user) {
        setErrorMessage(mapLoginError(error?.message ?? ""));
        return;
      }

      const roleRes = await fetch("/api/auth/role", { cache: "no-store" });
      const roleData = roleRes.ok
        ? ((await roleRes.json()) as { role?: string | null })
        : { role: "customer" };

      if (roleData.role === "admin") {
        window.location.href = "/admin";
        return;
      }

      window.location.href = safeNext || "/";
    } catch {
      setErrorMessage("Terjadi kesalahan saat menghubungi server.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMessage(null);
    setIsGoogleLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });

      if (error) {
        setErrorMessage("Gagal memulai login dengan Google.");
        setIsGoogleLoading(false);
      }
    } catch {
      setErrorMessage("Terjadi kesalahan saat memulai login dengan Google.");
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-between bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between px-5 py-10">
        <div className="flex flex-1 flex-col justify-center gap-10">
        {/* Brand Header */}
        <div className="flex flex-col items-center gap-2 text-center">
          <Link href="/" className="inline-flex items-center justify-center">
            <Image
              src="/logo.svg"
              alt="Keysha Kebaya"
              width={144}
              height={38}
              className="h-8 w-auto object-contain"
              priority
            />
          </Link>
          <h1 className="font-serif text-[31px] leading-tight font-normal text-foreground">
            Selamat Datang
          </h1>
        </div>

        {/* Form Card */}
        <div className="flex w-full flex-col gap-6">
          <h2 className="font-serif text-display font-normal text-foreground">
            Login
          </h2>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <Label
                htmlFor="email"
                className="text-base font-normal text-foreground"
              >
                Masukkan Email
              </Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                required
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="password"
                className="text-base font-normal text-foreground"
              >
                Masukkan Kata Sandi
              </Label>
              <div className="relative flex items-center">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Kata Sandi"
                  required
                  className="h-11 rounded-none border-border bg-card pr-12 pl-4 text-base text-foreground placeholder:text-placeholder"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute right-0 flex h-11 w-11 cursor-pointer items-center justify-center text-placeholder transition-colors hover:text-foreground"
                >
                  {showPassword ? (
                    <Eye className="h-5 w-5" strokeWidth={1.5} />
                  ) : (
                    <EyeOff className="h-5 w-5" strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </div>

            {errorMessage ? (
              <p className="bg-status-action-bg px-3 py-2 text-base text-status-action-text">
                {errorMessage}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isLoading || isGoogleLoading}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                "Masuk"
              )}
            </button>
          </form>

          <div className="flex flex-col items-center gap-2 text-center text-base">
            <Link
              href="/lupa-kata-sandi"
              className="px-2 py-1 text-foreground transition-colors hover:text-muted-foreground"
            >
              Lupa Kata Sandi
            </Link>
            <Link
              href="/daftar"
              className="px-2 py-1 text-foreground transition-colors hover:text-muted-foreground"
            >
              Belum Punya Akun?{" "}
              <span className="font-semibold">Daftar Disini</span>
            </Link>
          </div>

          <div className="flex flex-col items-center gap-2">
            <p className="text-base text-placeholder">Atau</p>
            <button
              type="button"
              disabled={isLoading || isGoogleLoading}
              onClick={() => void handleGoogleLogin()}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 border border-accent bg-transparent px-5 text-base font-normal text-accent transition-colors hover:bg-card disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isGoogleLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              <span>Login Dengan Google</span>
            </button>
          </div>
        </div>
      </div>

        <footer className="pt-10 text-center text-base text-placeholder">
          Keysha Kebaya 2026. All right reserved.
        </footer>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh w-full items-center justify-center bg-background text-base text-muted-foreground">
          Memuat...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
