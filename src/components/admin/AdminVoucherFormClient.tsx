"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, ChevronDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { BannerToggleSwitch } from "@/components/admin/BannerToggleSwitch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  formatShortDate,
  toDateInputValue,
  type AdminVoucher,
  type VoucherCategory,
} from "@/lib/admin-voucher";
import { cn } from "@/lib/utils";

function formatNumberInput(value: string): string {
  return value.replace(/[^0-9]/g, "");
}

export interface AdminVoucherFormClientProps {
  mode: "create" | "edit";
  initialVoucher?: AdminVoucher | null;
}

export function AdminVoucherFormClient({
  mode,
  initialVoucher = null,
}: AdminVoucherFormClientProps) {
  const router = useRouter();
  const isEdit = mode === "edit" && Boolean(initialVoucher);

  const [code, setCode] = useState(initialVoucher?.code ?? "");
  const [category, setCategory] = useState<VoucherCategory | "">(
    initialVoucher ? initialVoucher.category : ""
  );
  const [discountPercent, setDiscountPercent] = useState(
    initialVoucher ? String(initialVoucher.discount_percent) : ""
  );
  const [maxDiscount, setMaxDiscount] = useState(
    initialVoucher?.max_discount ? String(initialVoucher.max_discount) : ""
  );
  const [minPurchase, setMinPurchase] = useState(
    initialVoucher ? String(initialVoucher.min_purchase) : ""
  );
  const [quota, setQuota] = useState(
    initialVoucher ? String(initialVoucher.quota) : ""
  );
  const [expiresDate, setExpiresDate] = useState(
    initialVoucher ? toDateInputValue(initialVoucher.expires_at) : ""
  );
  const [isActive, setIsActive] = useState(
    initialVoucher ? initialVoucher.is_active : true
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const normalizedCode = code.trim().toUpperCase().replace(/\s+/g, "");
    if (!normalizedCode) {
      toast.error("Kode voucher wajib diisi.");
      return;
    }

    if (!category) {
      toast.error("Pilih kategori Promo atau Member terlebih dahulu.");
      return;
    }

    const discountNum = Number(discountPercent);
    if (!discountPercent || !Number.isFinite(discountNum) || discountNum < 1 || discountNum > 100) {
      toast.error("Diskon wajib diisi antara 1% hingga 100%.");
      return;
    }

    const minPurchaseNum = minPurchase ? Number(minPurchase) : 0;
    const maxDiscountNum = maxDiscount ? Number(maxDiscount) : null;
    const quotaNum = Number(quota);

    if (!quota || !Number.isFinite(quotaNum) || quotaNum < 1) {
      toast.error("Kuota voucher wajib diisi minimal 1.");
      return;
    }

    if (!expiresDate) {
      toast.error("Tanggal berakhir kode wajib diisi.");
      return;
    }

    const expiresAtIso = new Date(`${expiresDate}T23:59:59+07:00`).toISOString();

    setIsSaving(true);
    try {
      const endpoint =
        isEdit && initialVoucher
          ? `/api/admin/vouchers/${initialVoucher.id}`
          : "/api/admin/vouchers";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: normalizedCode,
          category,
          discount_percent: Math.round(discountNum),
          max_discount:
            maxDiscountNum !== null && maxDiscountNum > 0
              ? Math.round(maxDiscountNum)
              : null,
          min_purchase: Math.max(0, Math.round(minPurchaseNum)),
          quota: Math.round(quotaNum),
          expires_at: expiresAtIso,
          is_active: isActive,
        }),
      });

      const json = (await res.json()) as {
        voucher?: AdminVoucher;
        error?: string;
      };

      if (!res.ok || !json.voucher) {
        throw new Error(json.error ?? "Gagal menyimpan voucher.");
      }

      toast.success(
        isEdit
          ? "Voucher berhasil diperbarui."
          : "Voucher berhasil ditambahkan."
      );

      router.push("/admin/vouchers");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menyimpan voucher."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="flex min-h-dvh flex-col bg-background"
    >
      <AdminPageHeader
        title={isEdit ? "Edit Voucher" : "Tambah Voucher"}
        showBack
        backHref="/admin/vouchers"
      />

      {/* Form Body */}
      <div className="flex flex-1 flex-col gap-4 px-4 py-5 pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {/* Kode */}
        <div className="flex flex-col gap-2">
          <Label
            htmlFor="voucher-code"
            className="text-base font-medium text-foreground"
          >
            Kode
          </Label>
          <Input
            id="voucher-code"
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            disabled={isSaving}
            placeholder="Masukkan Kode Promo/Member"
            className="h-11 rounded-none border-border bg-card px-3.5 text-base text-foreground uppercase placeholder:normal-case placeholder:text-placeholder focus-visible:border-primary focus-visible:ring-0"
          />
        </div>

        {/* Kategori */}
        <div className="flex flex-col gap-2">
          <Label
            htmlFor="voucher-category"
            className="text-base font-medium text-foreground"
          >
            Kategori
          </Label>
          <div className="relative">
            <select
              id="voucher-category"
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as VoucherCategory | "")
              }
              disabled={isSaving}
              className={cn(
                "h-11 w-full appearance-none rounded-none border border-border bg-card pr-10 pl-3.5 text-base outline-none transition-colors focus:border-primary disabled:opacity-60",
                category ? "text-foreground" : "text-placeholder"
              )}
            >
              <option value="" disabled className="text-placeholder">
                Pilih Kategori Promo atau Member
              </option>
              <option value="promo" className="text-foreground">
                Promo
              </option>
              <option value="member" className="text-foreground">
                Member
              </option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.75}
            />
          </div>
        </div>

        {/* Diskon (%) */}
        <div className="flex flex-col gap-2">
          <Label
            htmlFor="voucher-discount"
            className="text-base font-medium text-foreground"
          >
            Diskon
          </Label>
          <div className="flex h-11 w-full items-stretch border border-border bg-card focus-within:border-primary">
            <input
              id="voucher-discount"
              type="text"
              inputMode="numeric"
              value={discountPercent}
              onChange={(e) => {
                const raw = formatNumberInput(e.target.value);
                if (raw === "" || Number(raw) <= 100) {
                  setDiscountPercent(raw);
                }
              }}
              disabled={isSaving}
              placeholder="Contoh: 20"
              className="flex-1 bg-transparent px-3.5 text-base text-foreground outline-none placeholder:text-placeholder disabled:opacity-60"
            />
            <div className="flex w-11 shrink-0 items-center justify-center border-l border-border bg-secondary text-base font-medium text-secondary-foreground">
              %
            </div>
          </div>
        </div>

        {/* Maks. Diskon & Min. Belanja */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <Label
              htmlFor="voucher-max-discount"
              className="text-base font-medium text-foreground"
            >
              Maks. Diskon
            </Label>
            <div className="flex h-11 w-full items-stretch border border-border bg-card focus-within:border-primary">
              <div className="flex shrink-0 items-center justify-center border-r border-border bg-secondary px-2.5 text-base font-medium text-secondary-foreground">
                Rp.
              </div>
              <input
                id="voucher-max-discount"
                type="text"
                inputMode="numeric"
                value={maxDiscount}
                onChange={(e) =>
                  setMaxDiscount(formatNumberInput(e.target.value))
                }
                disabled={isSaving}
                placeholder="Masukkan Harga"
                className="min-w-0 flex-1 bg-transparent px-2.5 text-base text-foreground outline-none placeholder:text-placeholder disabled:opacity-60"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label
              htmlFor="voucher-min-purchase"
              className="text-base font-medium text-foreground"
            >
              Min. Belanja
            </Label>
            <div className="flex h-11 w-full items-stretch border border-border bg-card focus-within:border-primary">
              <div className="flex shrink-0 items-center justify-center border-r border-border bg-secondary px-2.5 text-base font-medium text-secondary-foreground">
                Rp.
              </div>
              <input
                id="voucher-min-purchase"
                type="text"
                inputMode="numeric"
                value={minPurchase}
                onChange={(e) =>
                  setMinPurchase(formatNumberInput(e.target.value))
                }
                disabled={isSaving}
                placeholder="Masukkan Harga"
                className="min-w-0 flex-1 bg-transparent px-2.5 text-base text-foreground outline-none placeholder:text-placeholder disabled:opacity-60"
              />
            </div>
          </div>
        </div>

        {/* Kuota Voucher */}
        <div className="flex flex-col gap-2">
          <Label
            htmlFor="voucher-quota"
            className="text-base font-medium text-foreground"
          >
            Kuota Voucher
          </Label>
          <Input
            id="voucher-quota"
            type="text"
            inputMode="numeric"
            value={quota}
            onChange={(e) => setQuota(formatNumberInput(e.target.value))}
            disabled={isSaving}
            placeholder="Masukkan Jumlah Voucher"
            className="h-11 rounded-none border-border bg-card px-3.5 text-base text-foreground placeholder:text-placeholder focus-visible:border-primary focus-visible:ring-0"
          />
        </div>

        {/* Tanggal Berakhir Kode */}
        <div className="flex flex-col gap-2">
          <Label
            htmlFor="voucher-expires"
            className="text-base font-medium text-foreground"
          >
            Tanggal Berakhir Kode
          </Label>
          <div className="relative flex h-11 w-full items-center border border-border bg-card focus-within:border-primary">
            <span
              className={cn(
                "pointer-events-none flex-1 px-3.5 text-base",
                expiresDate ? "text-foreground" : "text-placeholder"
              )}
            >
              {expiresDate ? formatShortDate(expiresDate) : "DD/MM/YY"}
            </span>
            <Calendar
              className="pointer-events-none mr-3.5 h-4 w-4 shrink-0 text-muted-foreground"
              strokeWidth={1.75}
            />
            <input
              id="voucher-expires"
              type="date"
              value={expiresDate}
              onChange={(e) => setExpiresDate(e.target.value)}
              disabled={isSaving}
              aria-label="Tanggal Berakhir Kode"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            />
          </div>
        </div>
      </div>

      {/* Sticky Footer */}
      <footer className="fixed inset-x-0 bottom-0 z-30 mx-auto flex w-full max-w-md items-center justify-between gap-4 border-t border-divider bg-card px-4 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2.5">
          <BannerToggleSwitch
            checked={isActive}
            onCheckedChange={setIsActive}
            disabled={isSaving}
            ariaLabel="Status Voucher"
          />
          <span className="text-base font-medium text-foreground">
            Status Voucher
          </span>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="flex h-10 min-w-[120px] cursor-pointer items-center justify-center gap-2 bg-primary px-6 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          <span>Simpan</span>
        </button>
      </footer>
    </form>
  );
}
