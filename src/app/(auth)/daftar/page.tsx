"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

function mapSignUpError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("already registered") || lower.includes("already exists")) {
    return "Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.";
  }
  if (lower.includes("password should be at least")) {
    return "Kata sandi minimal harus 6 karakter.";
  }
  if (lower.includes("invalid email")) {
    return "Format email tidak valid.";
  }
  return "Gagal mendaftar. Silakan periksa data Anda dan coba lagi.";
}

export default function DaftarPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!fullName.trim() || !email.trim() || !phone.trim() || !password) {
      setErrorMessage("Semua kolom wajib diisi.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Kata sandi minimal 6 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
          },
        },
      });

      if (error) {
        setErrorMessage(mapSignUpError(error.message));
        return;
      }

      if (data.session) {
        router.push("/lengkapi-profil?next=/");
        router.refresh();
        return;
      }

      setSuccessMessage(
        "Pendaftaran berhasil! Silakan cek kotak masuk email Anda untuk memverifikasi akun sebelum login."
      );
    } catch {
      setErrorMessage("Terjadi kesalahan saat menghubungi server.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-between bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between px-5 py-10">
        <div className="flex flex-1 flex-col justify-center gap-8">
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

        <div className="flex w-full flex-col gap-6">
          <h2 className="font-serif text-display font-normal text-foreground">
            Daftar
          </h2>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <Label
                htmlFor="full_name"
                className="text-base font-normal text-foreground"
              >
                Nama Lengkap
              </Label>
              <Input
                id="full_name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Masukkan Nama Lengkap"
                required
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="email"
                className="text-base font-normal text-foreground"
              >
                Email
              </Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Masukkan Email"
                required
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="phone"
                className="text-base font-normal text-foreground"
              >
                No. HP
              </Label>
              <Input
                id="phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
                required
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="password"
                className="text-base font-normal text-foreground"
              >
                Kata Sandi
              </Label>
              <div className="relative flex items-center">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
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

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="confirm_password"
                className="text-base font-normal text-foreground"
              >
                Konfirmasi Kata Sandi
              </Label>
              <div className="relative flex items-center">
                <Input
                  id="confirm_password"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi Kata Sandi"
                  required
                  className="h-11 rounded-none border-border bg-card pr-12 pl-4 text-base text-foreground placeholder:text-placeholder"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? "Sembunyikan konfirmasi kata sandi"
                      : "Tampilkan konfirmasi kata sandi"
                  }
                  className="absolute right-0 flex h-11 w-11 cursor-pointer items-center justify-center text-placeholder transition-colors hover:text-foreground"
                >
                  {showConfirmPassword ? (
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

            {successMessage ? (
              <p className="bg-status-success-bg px-3 py-2 text-base text-status-success-text">
                {successMessage}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isLoading}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Mendaftar...</span>
                </>
              ) : (
                "Daftar"
              )}
            </button>
          </form>

          <div className="flex flex-col items-center text-center text-base">
            <Link
              href="/login"
              className="px-2 py-1 text-foreground transition-colors hover:text-muted-foreground"
            >
              Sudah Punya Akun?{" "}
              <span className="font-semibold">Masuk Disini</span>
            </Link>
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
