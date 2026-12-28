"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, ChevronRight, Loader2, User } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/storefront/Header";
import { cn } from "@/lib/utils";
import type { Profile, ProfileGender } from "@/types/database";

type EditableField = "full_name" | "phone" | "birth_date" | "gender";

const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function formatBirthDateDisplay(isoDate: string | null | undefined): string {
  if (!isoDate) return "Belum diatur";
  const match = String(isoDate).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return String(isoDate);
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const day = match[3];
  return `${day}-${MONTHS_ID[monthIdx] ?? match[2]}-${year}`;
}

function formatGenderDisplay(gender: ProfileGender | null | undefined): string {
  if (gender === "male") return "Laki-Laki";
  if (gender === "female") return "Perempuan";
  return "Belum diatur";
}

export function UbahProfilClient() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [primaryAddress, setPrimaryAddress] = useState<string | null>(null);
  const [maxBirthDate, setMaxBirthDate] = useState<string | undefined>(undefined);

  const [activeSheet, setActiveSheet] = useState<EditableField | null>(null);
  const [draftValue, setDraftValue] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingAll, setIsSavingAll] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const handleSaveAll = async () => {
    if (!profile || isSavingAll || isUploadingAvatar) return;

    const trimmedName = (profile.full_name ?? "").trim();
    if (!trimmedName) {
      toast.error("Nama wajib diisi.");
      return;
    }

    setIsSavingAll(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: trimmedName,
          phone: profile.phone?.trim() || null,
          birth_date: profile.birth_date || null,
          gender: profile.gender || null,
        }),
      });
      const json = (await res.json()) as {
        profile?: Profile;
        error?: string;
      };

      if (!res.ok || !json.profile) {
        toast.error(json.error ?? "Gagal menyimpan perubahan profil.");
        return;
      }

      toast.success("Perubahan profil berhasil disimpan.");
      router.replace("/akun");
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan saat menyimpan perubahan.");
    } finally {
      setIsSavingAll(false);
    }
  };

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const res = await fetch("/api/profile", { cache: "no-store" });
        if (!active) return;

        if (res.status === 401) {
          router.replace("/login?next=/akun/ubah-profil");
          return;
        }

        const json = (await res.json()) as {
          profile?: Profile | null;
          email?: string;
          primary_address?: string | null;
          error?: string;
        };

        if (!active) return;

        if (!res.ok) {
          console.error("[UbahProfilClient] Gagal memuat profil:", json.error);
          toast.error(json.error ?? "Gagal memuat data profil.");
          setIsLoading(false);
          return;
        }

        setMaxBirthDate(new Date().toISOString().slice(0, 10));
        setEmail(json.email ?? "");
        const fetched = json.profile ?? null;
        setProfile({
          id: fetched?.id ?? "",
          full_name: fetched?.full_name ?? null,
          phone: fetched?.phone ?? null,
          avatar_url: fetched?.avatar_url ?? null,
          birth_date: fetched?.birth_date
            ? String(fetched.birth_date).slice(0, 10)
            : null,
          gender:
            fetched?.gender === "female" || fetched?.gender === "male"
              ? fetched.gender
              : null,
        });
        setPrimaryAddress(json.primary_address ?? null);
      } catch (err) {
        console.error("[UbahProfilClient] Error:", err);
        if (active) toast.error("Tidak dapat terhubung ke server.");
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadData();
    return () => {
      active = false;
    };
  }, [router]);

  const openSheet = (field: EditableField) => {
    if (!profile) return;
    if (field === "full_name") setDraftValue(profile.full_name ?? "");
    else if (field === "phone") setDraftValue(profile.phone ?? "");
    else if (field === "birth_date") setDraftValue(profile.birth_date ?? "");
    else if (field === "gender") setDraftValue(profile.gender ?? "");
    setActiveSheet(field);
  };

  const closeSheet = () => {
    if (isSaving) return;
    setActiveSheet(null);
    setDraftValue("");
  };

  const handleSaveField = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSheet || !profile || isSaving) return;

    const payload: Record<string, string | null> = {};
    if (activeSheet === "full_name") {
      const trimmed = draftValue.trim();
      if (!trimmed) {
        toast.error("Nama wajib diisi.");
        return;
      }
      payload.full_name = trimmed;
    } else if (activeSheet === "phone") {
      payload.phone = draftValue.trim() || null;
    } else if (activeSheet === "birth_date") {
      payload.birth_date = draftValue.trim() || null;
    } else if (activeSheet === "gender") {
      payload.gender = draftValue || null;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        profile?: Profile;
        error?: string;
      };

      if (!res.ok || !json.profile) {
        toast.error(json.error ?? "Gagal menyimpan perubahan.");
        return;
      }

      setProfile((prev) => ({
        ...(prev ?? { id: json.profile!.id }),
        full_name: json.profile!.full_name,
        phone: json.profile!.phone,
        birth_date: json.profile!.birth_date
          ? String(json.profile!.birth_date).slice(0, 10)
          : null,
        gender:
          json.profile!.gender === "female" || json.profile!.gender === "male"
            ? json.profile!.gender
            : null,
      }));
      toast.success("Profil berhasil diperbarui.");
      setActiveSheet(null);
      setDraftValue("");
    } catch {
      toast.error("Terjadi kesalahan saat menyimpan perubahan.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Hanya file gambar yang diperbolehkan.");
      event.target.value = "";
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 3 MB.");
      event.target.value = "";
      return;
    }

    setIsUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/profile/avatar", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        avatar_url?: string;
        columnMissing?: boolean;
        error?: string;
      };

      if (!res.ok || !json.avatar_url) {
        toast.error(json.error ?? "Gagal mengunggah foto profil.");
        return;
      }

      setProfile((prev) =>
        prev ? { ...prev, avatar_url: json.avatar_url } : prev
      );

      if (json.columnMissing) {
        toast.info(
          "Foto diunggah. Tambahkan kolom avatar_url di tabel profiles agar tersimpan permanen."
        );
      } else {
        toast.success("Foto profil berhasil diperbarui.");
      }
    } catch {
      toast.error("Terjadi kesalahan saat mengunggah foto.");
    } finally {
      setIsUploadingAvatar(false);
      event.target.value = "";
    }
  };

  const sheetLabel =
    activeSheet === "full_name"
      ? "Nama"
      : activeSheet === "phone"
        ? "No. Handphone"
        : activeSheet === "birth_date"
          ? "Tanggal Lahir"
          : "Jenis Kelamin";

  return (
    <div className="mx-auto min-h-[100dvh] max-w-md bg-card pb-[calc(5.25rem+env(safe-area-inset-bottom))] text-foreground">
      <Header variant="subpage" title="Ubah Profil" />

      {isLoading ? (
        <div className="flex flex-col items-center gap-6 px-4 pt-10">
          <div className="size-14 animate-pulse rounded-full bg-muted" />
          <div className="flex w-full flex-col gap-4">
            <div className="h-5 w-full animate-pulse bg-muted" />
            <div className="h-5 w-full animate-pulse bg-muted" />
            <div className="h-5 w-full animate-pulse bg-muted" />
            <div className="h-5 w-full animate-pulse bg-muted" />
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-5 px-4 pt-8 pb-10">
          {/* Avatar + Ubah Foto Profil */}
          <div className="flex flex-col items-center gap-1">
            <div className="relative flex size-[56px] items-center justify-center overflow-hidden rounded-full bg-secondary text-primary">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name ?? "Foto Profil"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-6 w-6" strokeWidth={1.5} />
              )}
              {isUploadingAvatar ? (
                <div className="absolute inset-0 flex items-center justify-center bg-foreground/40 text-primary-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              ) : null}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleAvatarChange(e)}
              className="hidden"
            />

            <button
              type="button"
              disabled={isUploadingAvatar}
              onClick={() => fileInputRef.current?.click()}
              className="flex h-11 cursor-pointer items-center justify-center gap-2 px-5 text-base font-normal text-primary transition-opacity hover:opacity-70 disabled:opacity-60"
            >
              <Camera className="h-5 w-5" strokeWidth={1.5} />
              <span>
                {isUploadingAvatar ? "Mengunggah..." : "Ubah Foto Profil"}
              </span>
            </button>
          </div>

          {/* List Baris Informasi Profil (sesuai Figma 157:8734) */}
          <div className="flex w-full flex-col gap-4">
            {/* Nama */}
            <button
              type="button"
              onClick={() => openSheet("full_name")}
              className="flex w-full cursor-pointer items-center justify-between gap-2 text-left transition-opacity hover:opacity-75"
            >
              <span className="w-[110px] shrink-0 text-base font-normal text-placeholder">
                Nama
              </span>
              <span className="flex min-w-0 flex-1 items-center justify-end gap-1">
                <span className="truncate text-right text-base font-normal text-primary">
                  {profile?.full_name || "Belum diatur"}
                </span>
                <ChevronRight
                  className="h-5 w-5 shrink-0 text-placeholder"
                  strokeWidth={1.5}
                />
              </span>
            </button>

            {/* No. Handphone */}
            <button
              type="button"
              onClick={() => openSheet("phone")}
              className="flex w-full cursor-pointer items-center justify-between gap-2 text-left transition-opacity hover:opacity-75"
            >
              <span className="w-[110px] shrink-0 text-base font-normal text-placeholder">
                No. Handphone
              </span>
              <span className="flex min-w-0 flex-1 items-center justify-end gap-1">
                <span className="truncate text-right text-base font-normal text-primary tabular-nums">
                  {profile?.phone || "Belum diatur"}
                </span>
                <ChevronRight
                  className="h-5 w-5 shrink-0 text-placeholder"
                  strokeWidth={1.5}
                />
              </span>
            </button>

            {/* Tanggal Lahir */}
            <button
              type="button"
              onClick={() => openSheet("birth_date")}
              className="flex w-full cursor-pointer items-center justify-between gap-2 text-left transition-opacity hover:opacity-75"
            >
              <span className="w-[110px] shrink-0 text-base font-normal text-placeholder">
                Tanggal Lahir
              </span>
              <span className="flex min-w-0 flex-1 items-center justify-end gap-1">
                <span className="truncate text-right text-base font-normal text-primary">
                  {formatBirthDateDisplay(profile?.birth_date)}
                </span>
                <ChevronRight
                  className="h-5 w-5 shrink-0 text-placeholder"
                  strokeWidth={1.5}
                />
              </span>
            </button>

            {/* Jenis Kelamin */}
            <button
              type="button"
              onClick={() => openSheet("gender")}
              className="flex w-full cursor-pointer items-center justify-between gap-2 text-left transition-opacity hover:opacity-75"
            >
              <span className="w-[110px] shrink-0 text-base font-normal text-placeholder">
                Jenis Kelamin
              </span>
              <span className="flex min-w-0 flex-1 items-center justify-end gap-1">
                <span className="truncate text-right text-base font-normal text-primary">
                  {formatGenderDisplay(profile?.gender)}
                </span>
                <ChevronRight
                  className="h-5 w-5 shrink-0 text-placeholder"
                  strokeWidth={1.5}
                />
              </span>
            </button>

            {/* Email (Read-only) */}
            <div className="flex w-full items-center justify-between gap-2 pr-[24px] text-base font-normal text-placeholder">
              <span className="w-[110px] shrink-0">Email</span>
              <span className="min-w-0 flex-1 truncate text-right">
                {email || "-"}
              </span>
            </div>

            {/* Alamat Utama (Read-only) */}
            <div className="flex w-full items-start justify-between gap-2 pr-[24px] text-base font-normal text-placeholder">
              <span className="w-[110px] shrink-0">Alamat Utama</span>
              <span className="min-w-0 flex-1 text-right leading-[1.5]">
                {primaryAddress || "Belum ada alamat utama"}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Bottom Button: Simpan Perubahan */}
      {!isLoading ? (
        <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-divider bg-card">
          <div className="mx-auto max-w-md p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <button
              type="button"
              disabled={isSavingAll || isUploadingAvatar || isSaving}
              onClick={() => void handleSaveAll()}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSavingAll ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                "Simpan Perubahan"
              )}
            </button>
          </div>
        </div>
      ) : null}

      {/* Bottom Sheet Editor per Field (sesuai Figma 157:8757) */}
      {activeSheet ? (
        <div
          className="fixed inset-y-0 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col justify-end overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label={`Ubah ${sheetLabel}`}
        >
          <button
            type="button"
            aria-label="Tutup sheet"
            disabled={isSaving}
            onClick={closeSheet}
            className="absolute inset-0 cursor-pointer bg-foreground/40 disabled:cursor-not-allowed"
          />

          <form
            onSubmit={(e) => void handleSaveField(e)}
            className="relative z-10 flex w-full flex-col gap-4 border-t border-border bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
          >
            <div className="flex flex-col gap-2">
              <label
                htmlFor="profile-sheet-input"
                className="text-base font-normal text-primary"
              >
                {sheetLabel}
              </label>

              {activeSheet === "gender" ? (
                <div
                  role="radiogroup"
                  aria-label="Jenis Kelamin"
                  className="grid grid-cols-2 gap-2"
                >
                  {(
                    [
                      { value: "female", label: "Perempuan" },
                      { value: "male", label: "Laki-Laki" },
                    ] as const
                  ).map((opt) => {
                    const selected = draftValue === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={isSaving}
                        onClick={() => setDraftValue(opt.value)}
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
              ) : (
                <input
                  id="profile-sheet-input"
                  type={
                    activeSheet === "phone"
                      ? "tel"
                      : activeSheet === "birth_date"
                        ? "date"
                        : "text"
                  }
                  value={draftValue}
                  max={activeSheet === "birth_date" ? maxBirthDate : undefined}
                  onChange={(e) => setDraftValue(e.target.value)}
                  autoFocus
                  disabled={isSaving}
                  placeholder={
                    activeSheet === "full_name"
                      ? "Masukkan Nama Lengkap"
                      : activeSheet === "phone"
                        ? "Masukkan No. Handphone"
                        : undefined
                  }
                  className="h-11 w-full rounded-none border border-primary bg-card px-4 text-[16px] text-primary outline-none placeholder:text-placeholder disabled:opacity-60"
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={closeSheet}
                className="flex h-11 cursor-pointer items-center justify-center bg-transparent px-5 text-base font-normal text-primary transition-opacity hover:opacity-70 disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex h-11 cursor-pointer items-center justify-center gap-2 bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Simpan"
                )}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
