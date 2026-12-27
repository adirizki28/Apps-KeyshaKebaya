"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export default function ResetKataSandiPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (password.length < 6) {
      setErrorMessage("Kata sandi baru minimal 6 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setErrorMessage(
          "Gagal memperbarui kata sandi. Pastikan Anda membuka halaman ini dari tautan reset email."
        );
        return;
      }

      toast.success("Kata sandi berhasil diperbarui. Silakan login kembali.");
      router.push("/login");
    } catch {
      setErrorMessage("Terjadi kesalahan saat menghubungi server.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-between bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between px-5 py-10">
        <div className="flex flex-1 flex-col justify-center gap-10">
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
            Reset Kata Sandi
          </h1>
        </div>

        <div className="flex w-full flex-col gap-6">
          <p className="text-base text-muted-foreground">
            Silakan masukkan kata sandi baru untuk akun Keysha Kebaya Anda.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <Label
                htmlFor="password"
                className="text-base font-normal text-foreground"
              >
                Kata Sandi Baru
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
                Konfirmasi Kata Sandi Baru
              </Label>
              <div className="relative flex items-center">
                <Input
                  id="confirm_password"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi Kata Sandi Baru"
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

            <button
              type="submit"
              disabled={isLoading}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                "Simpan Kata Sandi Baru"
              )}
            </button>
          </form>
        </div>
      </div>

        <footer className="pt-10 text-center text-base text-placeholder">
          Keysha Kebaya 2026. All right reserved.
        </footer>
      </div>
    </div>
  );
}
