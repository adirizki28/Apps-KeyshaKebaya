"use client";

import { useEffect, useRef, useState } from "react";
import { Archive, ImagePlus, Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { BannerToggleSwitch } from "@/components/admin/BannerToggleSwitch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { Banner } from "@/types/database";

const SORT_OPTIONS = [1, 2, 3] as const;

export interface BannerFormSheetProps {
  open: boolean;
  mode: "create" | "edit";
  banner: Banner | null;
  onClose: () => void;
  onSaved: (savedBanner: Banner, mode: "create" | "edit") => void;
}

export function BannerFormSheet({
  open,
  mode,
  banner,
  onClose,
  onSaved,
}: BannerFormSheetProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState(
    mode === "edit" && banner ? (banner.alt_text ?? "") : ""
  );
  const [imageUrl, setImageUrl] = useState(
    mode === "edit" && banner ? (banner.image_url ?? "") : ""
  );
  const [sortOrder, setSortOrder] = useState<number>(
    mode === "edit" && banner && banner.sort_order >= 1 && banner.sort_order <= 3
      ? banner.sort_order
      : 1
  );
  const [isActive, setIsActive] = useState(
    mode === "edit" && banner ? Boolean(banner.is_active) : true
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSaving && !isArchiving && !isUploading) {
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, isSaving, isArchiving, isUploading, onClose]);

  if (!open) return null;

  const isBusy = isUploading || isSaving || isArchiving;

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Hanya file gambar yang diperbolehkan.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran gambar maksimal 5 MB.");
      event.target.value = "";
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/banners/upload", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as { url?: string; error?: string };

      if (!res.ok || !json.url) {
        throw new Error(json.error ?? "Gagal mengunggah gambar banner.");
      }

      setImageUrl(json.url);
      toast.success("Gambar banner berhasil diunggah.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengunggah gambar banner."
      );
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();

    const trimmedTitle = title.trim();
    if (!imageUrl.trim()) {
      toast.error("Silakan upload gambar banner terlebih dahulu.");
      return;
    }
    if (!trimmedTitle) {
      toast.error("Judul Banner Promo wajib diisi.");
      return;
    }

    setIsSaving(true);
    try {
      const isEdit = mode === "edit" && banner;
      const endpoint = isEdit
        ? `/api/admin/banners/${banner.id}`
        : "/api/admin/banners";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alt_text: trimmedTitle,
          image_url: imageUrl.trim(),
          sort_order: sortOrder,
          is_active: isActive,
        }),
      });
      const json = (await res.json()) as { banner?: Banner; error?: string };

      if (!res.ok || !json.banner) {
        throw new Error(json.error ?? "Gagal menyimpan banner promo.");
      }

      toast.success(
        isEdit
          ? "Banner promo berhasil diperbarui."
          : "Banner promo berhasil ditambahkan."
      );
      onSaved(json.banner, mode);
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menyimpan banner promo."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleArchive = async () => {
    if (mode !== "edit" || !banner) return;

    setIsArchiving(true);
    try {
      const res = await fetch(`/api/admin/banners/${banner.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: false }),
      });
      const json = (await res.json()) as { banner?: Banner; error?: string };

      if (!res.ok || !json.banner) {
        throw new Error(json.error ?? "Gagal mengarsipkan banner.");
      }

      toast.success("Banner promo berhasil diarsipkan.");
      onSaved(json.banner, "edit");
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengarsipkan banner."
      );
    } finally {
      setIsArchiving(false);
    }
  };

  return (
    <div
      className="fixed inset-y-0 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col justify-end overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="banner-sheet-title"
    >
      {/* Overlay gelap terkunci di dalam frame mobile */}
      <button
        type="button"
        aria-label="Tutup modal banner"
        disabled={isBusy}
        onClick={onClose}
        className="absolute inset-0 cursor-pointer bg-foreground/45 transition-opacity disabled:cursor-not-allowed"
      />

      {/* Bottom Sheet Panel */}
      <form
        onSubmit={(e) => void handleSave(e)}
        className="relative z-10 flex max-h-[90vh] w-full flex-col border-t border-border bg-card text-foreground"
      >
        {/* Sheet Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-divider px-4 py-3.5">
          <h2
            id="banner-sheet-title"
            className="font-serif text-h2 font-normal text-foreground"
          >
            {mode === "edit" ? "Edit Banner Promo" : "Tambah Banner Promo"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Tutup"
            className="-mr-1.5 flex h-9 w-9 cursor-pointer items-center justify-center text-primary transition-opacity hover:opacity-70 disabled:opacity-50"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 py-5">
          {/* Upload Banner */}
          <div className="flex flex-col gap-2">
            <Label className="text-base font-medium text-foreground">
              Upload Banner
            </Label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
              disabled={isBusy}
            />

            {imageUrl ? (
              <div className="flex flex-col gap-2">
                <div className="relative aspect-412/176 w-full overflow-hidden border border-border bg-muted">
                  <img
                    src={imageUrl}
                    alt={title || "Preview banner promo"}
                    className="h-full w-full object-cover"
                  />
                  {isUploading ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-foreground/40 text-primary-foreground">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 border border-border bg-background px-3 text-base text-primary transition-colors hover:bg-secondary disabled:opacity-60"
                  >
                    <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Ganti Gambar</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setImageUrl("")}
                    aria-label="Hapus preview gambar"
                    className="flex h-9 cursor-pointer items-center justify-center border border-border bg-card px-3 text-base text-status-action-text transition-colors hover:bg-status-action-bg disabled:opacity-60"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => fileInputRef.current?.click()}
                className="flex aspect-412/176 w-full cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-accent bg-background px-4 text-center transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    <span className="text-base text-muted-foreground">
                      Mengunggah gambar...
                    </span>
                  </>
                ) : (
                  <>
                    <ImagePlus
                      className="h-7 w-7 text-accent"
                      strokeWidth={1.5}
                    />
                    <div className="flex flex-col gap-0.5">
                      <span className="text-base font-medium text-primary">
                        Upload Banner
                      </span>
                      <span className="text-caption text-muted-foreground">
                        Rasio disarankan 412×176 px (JPG/PNG/WebP, maks. 5 MB)
                      </span>
                    </div>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Input Judul Banner Promo */}
          <div className="flex flex-col gap-2">
            <Label
              htmlFor="banner-title-input"
              className="text-base font-medium text-foreground"
            >
              Judul Banner Promo
            </Label>
            <Input
              id="banner-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isBusy}
              placeholder="Contoh: Promo Tahun Baru Keysha Kebaya"
              className="h-11 rounded-none border-border bg-card px-3.5 text-base text-foreground placeholder:text-placeholder focus-visible:border-primary focus-visible:ring-0"
            />
          </div>

          {/* Selector Urutan Banner */}
          <div className="flex flex-col gap-2">
            <Label className="text-base font-medium text-foreground">
              Urutan Banner
            </Label>
            <div
              role="radiogroup"
              aria-label="Urutan Banner"
              className="grid grid-cols-3 gap-2.5"
            >
              {SORT_OPTIONS.map((num) => {
                const selected = sortOrder === num;
                return (
                  <button
                    key={num}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={isBusy}
                    onClick={() => setSortOrder(num)}
                    className={cn(
                      "flex h-11 cursor-pointer items-center justify-center border text-h3 font-medium transition-colors disabled:opacity-60",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-foreground hover:bg-background"
                    )}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
            <p className="text-caption text-muted-foreground">
              Banner dengan urutan 1 akan tampil paling depan di beranda.
            </p>
          </div>

          {/* Tombol Arsipkan Banner (hanya mode Edit) */}
          {mode === "edit" && banner ? (
            <button
              type="button"
              disabled={isBusy || !banner.is_active}
              onClick={() => void handleArchive()}
              className={cn(
                "flex h-11 w-full cursor-pointer items-center justify-center gap-2 border px-4 text-base font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                banner.is_active
                  ? "border-status-action-text/30 bg-status-action-bg text-status-action-text hover:border-status-action-text"
                  : "border-border bg-status-default-bg text-status-default-text"
              )}
            >
              {isArchiving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Archive className="h-4 w-4" strokeWidth={1.75} />
              )}
              <span>
                {banner.is_active
                  ? "Arsipkan Banner"
                  : "Banner Sudah Diarsipkan"}
              </span>
            </button>
          ) : null}
        </div>

        {/* Sticky Sheet Footer */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-divider bg-card px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <BannerToggleSwitch
              checked={isActive}
              onCheckedChange={setIsActive}
              disabled={isBusy}
              ariaLabel="Tampilkan Banner"
            />
            <span className="text-base font-medium text-foreground">
              Tampilkan Banner
            </span>
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className="flex h-10 min-w-[116px] cursor-pointer items-center justify-center gap-2 bg-primary px-6 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            <span>Simpan</span>
          </button>
        </div>
      </form>
    </div>
  );
}
