"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export default function LupaKataSandiPage() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email.trim()) {
      setErrorMessage("Email wajib diisi.");
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/reset-kata-sandi`,
        }
      );

      if (error) {
        setErrorMessage(
          "Gagal mengirim tautan reset kata sandi. Pastikan email valid."
        );
        return;
      }

      setSuccessMessage(
        "Tautan reset kata sandi telah dikirim ke email Anda. Silakan periksa kotak masuk atau folder spam."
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
            Lupa Kata Sandi
          </h1>
        </div>

        <div className="flex w-full flex-col gap-6">
          <p className="text-base text-muted-foreground">
            Masukkan email akun Anda. Kami akan mengirimkan tautan untuk
            mengatur ulang kata sandi.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
                placeholder="Masukkan Email Terdaftar"
                required
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
              />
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
                  <span>Mengirim...</span>
                </>
              ) : (
                "Kirim Tautan Reset"
              )}
            </button>
          </form>

          <div className="text-center text-base">
            <Link
              href="/login"
              className="px-2 py-1 text-foreground transition-colors hover:text-muted-foreground"
            >
              Kembali ke <span className="font-semibold">Login</span>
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
