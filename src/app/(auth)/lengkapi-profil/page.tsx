"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Calendar, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { ProfileGender } from "@/types/database";

const GENDER_OPTIONS: Array<{ value: ProfileGender; label: string }> = [
  { value: "female", label: "Perempuan" },
  { value: "male", label: "Laki-laki" },
];

function LengkapiProfilForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next") ?? "/";
  const safeNext =
    nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  const [userId, setUserId] = useState<string | null>(null);
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<ProfileGender | "">("");
  const [maxBirthDate, setMaxBirthDate] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;
      setMaxBirthDate(new Date().toISOString().slice(0, 10));

      if (!user) {
        router.replace(
          `/login?next=${encodeURIComponent(`/lengkapi-profil?next=${safeNext}`)}`
        );
        return;
      }

      setUserId(user.id);

      const { data: profile } = await supabase
        .from("profiles")
        .select("birth_date, gender")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;

      if (profile?.birth_date && profile?.gender) {
        router.replace(safeNext);
        return;
      }

      if (profile?.birth_date) {
        setBirthDate(String(profile.birth_date).slice(0, 10));
      }
      if (profile?.gender === "female" || profile?.gender === "male") {
        setGender(profile.gender);
      }

      setIsLoading(false);
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [router, safeNext]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || isSaving) return;

    if (!birthDate && !gender) {
      toast.error("Pilih tanggal lahir atau jenis kelamin terlebih dahulu.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birth_date: birthDate || null,
          gender: gender || null,
        }),
      });
      const json = (await res.json()) as { error?: string };

      if (!res.ok) {
        toast.error(`Gagal menyimpan profil: ${json.error ?? "Terjadi kesalahan."}`);
        return;
      }

      toast.success("Profil berhasil dilengkapi.");
      router.replace(safeNext);
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan saat menyimpan profil.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-background text-base text-muted-foreground">
        Memuat...
      </div>
    );
  }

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
            <h1 className="font-serif text-[28px] leading-tight font-normal text-foreground">
              Lengkapi Profil
            </h1>
            <p className="max-w-xs text-base text-muted-foreground">
              Bantu kami memberikan rekomendasi koleksi &amp; promo yang lebih
              sesuai untuk Anda.
            </p>
          </div>

          <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-5">
            {/* Tanggal Lahir */}
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="onboarding-birth-date"
                className="text-base font-normal text-foreground"
              >
                Tanggal Lahir
              </Label>
              <div className="relative flex h-11 w-full items-center border border-border bg-card px-3.5 focus-within:border-primary">
                <Calendar
                  className="mr-2.5 h-4 w-4 shrink-0 text-placeholder"
                  strokeWidth={1.75}
                />
                <input
                  id="onboarding-birth-date"
                  type="date"
                  value={birthDate}
                  max={maxBirthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  disabled={isSaving}
                  className="w-full bg-transparent text-base text-foreground outline-none"
                />
              </div>
            </div>

            {/* Jenis Kelamin */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-base font-normal text-foreground">
                Jenis Kelamin
              </Label>
              <div
                role="radiogroup"
                aria-label="Jenis Kelamin"
                className="grid grid-cols-2 gap-2.5"
              >
                {GENDER_OPTIONS.map((opt) => {
                  const selected = gender === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={isSaving}
                      onClick={() => setGender(opt.value)}
                      className={cn(
                        "flex h-11 cursor-pointer items-center justify-center border px-4 text-base font-normal transition-colors disabled:opacity-60",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:border-accent"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="submit"
                disabled={isSaving}
                className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  "Simpan"
                )}
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => router.replace(safeNext)}
                className="flex h-10 w-full cursor-pointer items-center justify-center bg-transparent px-4 text-base font-normal text-muted-foreground transition-colors hover:text-primary disabled:opacity-60"
              >
                Lewati Dulu
              </button>
            </div>
          </form>
        </div>

        <footer className="pt-10 text-center text-base text-placeholder">
          Keysha Kebaya 2026. All right reserved.
        </footer>
      </div>
    </div>
  );
}

export default function LengkapiProfilPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh w-full items-center justify-center bg-background text-base text-muted-foreground">
          Memuat...
        </div>
      }
    >
      <LengkapiProfilForm />
    </Suspense>
  );
}
