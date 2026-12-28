"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Loader2,
  LogOut,
  Save,
  Store,
  Truck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import type { AdminStoreSettings } from "@/lib/admin-settings";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { BannerToggleSwitch } from "@/components/admin/BannerToggleSwitch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getInitials } from "@/lib/admin-customer";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { PaymentMethod } from "@/types/database";

export interface AdminSettingsClientProps {
  initialSettings: AdminStoreSettings;
  initialPaymentMethods: PaymentMethod[];
  adminName: string;
  adminEmail: string;
}

export function AdminSettingsClient({
  initialSettings,
  initialPaymentMethods,
  adminName,
  adminEmail,
}: AdminSettingsClientProps) {
  const router = useRouter();

  const [storeName, setStoreName] = useState(initialSettings.store_name);
  const [whatsappNumber, setWhatsappNumber] = useState(
    initialSettings.whatsapp_number
  );
  const [storeEmail, setStoreEmail] = useState(initialSettings.store_email);
  const [isOpen, setIsOpen] = useState(initialSettings.is_open);

  const [originName, setOriginName] = useState(
    initialSettings.origin_contact_name
  );
  const [originPhone, setOriginPhone] = useState(
    initialSettings.origin_contact_phone
  );
  const [originAddress, setOriginAddress] = useState(
    initialSettings.origin_address
  );
  const [originPostalCode, setOriginPostalCode] = useState(
    initialSettings.origin_postal_code
  );

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(
    initialPaymentMethods
  );
  const [togglingPaymentId, setTogglingPaymentId] = useState<string | null>(
    null
  );

  const [isSaving, setIsSaving] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const isBusy = isSaving || isSigningOut;

  const handleTogglePaymentMethod = async (
    method: PaymentMethod,
    nextActive: boolean
  ) => {
    const key = method.id || method.code;
    setTogglingPaymentId(key);
    setPaymentMethods((prev) =>
      prev.map((m) =>
        (m.id || m.code) === key ? { ...m, is_active: nextActive } : m
      )
    );

    try {
      const res = await fetch("/api/admin/payment-methods", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: method.id,
          code: method.code,
          is_active: nextActive,
        }),
      });

      const json = (await res.json()) as {
        paymentMethod?: PaymentMethod;
        error?: string;
      };

      if (!res.ok || !json.paymentMethod) {
        throw new Error(
          json.error ?? "Gagal mengubah status metode pembayaran."
        );
      }

      toast.success(
        `${method.label || method.name || method.code} ${nextActive ? "diaktifkan" : "dinonaktifkan"}.`
      );
      router.refresh();
    } catch (err) {
      setPaymentMethods((prev) =>
        prev.map((m) =>
          (m.id || m.code) === key ? { ...m, is_active: !nextActive } : m
        )
      );
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal mengubah status metode pembayaran."
      );
    } finally {
      setTogglingPaymentId(null);
    }
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();

    const trimmedStoreName = storeName.trim();
    if (!trimmedStoreName) {
      toast.error("Nama Toko wajib diisi.");
      return;
    }

    const trimmedEmail = storeEmail.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast.error("Format Email Toko tidak valid.");
      return;
    }

    const cleanPostal = originPostalCode.replace(/\D/g, "").slice(0, 5);
    if (cleanPostal && cleanPostal.length !== 5) {
      toast.error("Kode Pos harus terdiri dari 5 digit angka.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          store_name: trimmedStoreName,
          whatsapp_number: whatsappNumber.trim(),
          store_email: trimmedEmail,
          is_open: isOpen,
          origin_contact_name: originName.trim(),
          origin_contact_phone: originPhone.trim(),
          origin_address: originAddress.trim(),
          origin_postal_code: cleanPostal,
        }),
      });

      const json = (await res.json()) as {
        settings?: AdminStoreSettings;
        optionalColumnsPending?: boolean;
        error?: string;
      };

      if (!res.ok || !json.settings) {
        throw new Error(json.error ?? "Gagal menyimpan pengaturan toko.");
      }

      if (json.optionalColumnsPending) {
        toast.success(
          "Pengaturan pengiriman disimpan. Jalankan migrasi SQL untuk menyimpan WA, Email & Status Toko."
        );
      } else {
        toast.success("Pengaturan toko berhasil disimpan.");
      }

      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan pengaturan toko."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Gagal keluar dari akun admin.");
      setIsSigningOut(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSave(e)}
      className="flex min-h-dvh flex-col bg-card"
    >
      <AdminPageHeader title="Pengaturan" />

      <div className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {/* Section 1: Profil Toko */}
        <section className="flex flex-col gap-4 border border-border bg-card p-4">
          <div className="flex items-center gap-2 border-b border-divider pb-2.5">
            <Store className="h-4 w-4 text-accent" strokeWidth={1.75} />
            <h2 className="text-h3 font-semibold text-foreground">
              Profil Toko
            </h2>
          </div>

          <div className="flex flex-col gap-2">
            <Label
              htmlFor="store-name"
              className="text-base font-medium text-foreground"
            >
              Nama Toko
            </Label>
            <Input
              id="store-name"
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              disabled={isBusy}
              placeholder="Keysha Kebaya"
              className="h-11 rounded-none border-border bg-card px-3.5 text-base text-foreground placeholder:text-placeholder focus-visible:border-primary focus-visible:ring-0"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label
              htmlFor="store-whatsapp"
              className="text-base font-medium text-foreground"
            >
              Nomor WhatsApp Admin / CS
            </Label>
            <Input
              id="store-whatsapp"
              type="tel"
              inputMode="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              disabled={isBusy}
              placeholder="Contoh: 081234567890"
              className="h-11 rounded-none border-border bg-card px-3.5 text-base text-foreground placeholder:text-placeholder tabular-nums focus-visible:border-primary focus-visible:ring-0"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label
              htmlFor="store-email"
              className="text-base font-medium text-foreground"
            >
              Email Toko
            </Label>
            <Input
              id="store-email"
              type="email"
              value={storeEmail}
              onChange={(e) => setStoreEmail(e.target.value)}
              disabled={isBusy}
              placeholder="Contoh: admin@keyshakebaya.com"
              className="h-11 rounded-none border-border bg-card px-3.5 text-base text-foreground placeholder:text-placeholder focus-visible:border-primary focus-visible:ring-0"
            />
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-divider pt-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-base font-medium text-foreground">
                Status Toko
              </span>
              <span className="text-caption text-muted-foreground">
                {isOpen
                  ? "Toko sedang buka dan menerima pesanan"
                  : "Toko tutup sementara"}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span
                className={cn(
                  "px-2 py-0.5 text-caption font-medium",
                  isOpen
                    ? "bg-status-success-bg text-status-success-text"
                    : "bg-status-warning-bg text-status-warning-text"
                )}
              >
                {isOpen ? "Buka" : "Tutup"}
              </span>
              <BannerToggleSwitch
                checked={isOpen}
                onCheckedChange={setIsOpen}
                disabled={isBusy}
                ariaLabel="Status Toko Buka atau Tutup Sementara"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Pengiriman & Alamat Asal (Biteship) */}
        <section className="flex flex-col gap-4 border border-border bg-card p-4">
          <div className="flex items-center gap-2 border-b border-divider pb-2.5">
            <Truck className="h-4 w-4 text-accent" strokeWidth={1.75} />
            <h2 className="text-h3 font-semibold text-foreground">
              Pengiriman &amp; Alamat Asal (Biteship)
            </h2>
          </div>

          <div className="flex flex-col gap-2">
            <Label
              htmlFor="origin-name"
              className="text-base font-medium text-foreground"
            >
              Nama Pengirim
            </Label>
            <Input
              id="origin-name"
              type="text"
              value={originName}
              onChange={(e) => setOriginName(e.target.value)}
              disabled={isBusy}
              placeholder="Contoh: Gudang Keysha Kebaya"
              className="h-11 rounded-none border-border bg-card px-3.5 text-base text-foreground placeholder:text-placeholder focus-visible:border-primary focus-visible:ring-0"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label
              htmlFor="origin-phone"
              className="text-base font-medium text-foreground"
            >
              Nomor HP Pengirim
            </Label>
            <Input
              id="origin-phone"
              type="tel"
              inputMode="tel"
              value={originPhone}
              onChange={(e) => setOriginPhone(e.target.value)}
              disabled={isBusy}
              placeholder="Contoh: 085721314868"
              className="h-11 rounded-none border-border bg-card px-3.5 text-base text-foreground placeholder:text-placeholder tabular-nums focus-visible:border-primary focus-visible:ring-0"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label
              htmlFor="origin-address"
              className="text-base font-medium text-foreground"
            >
              Alamat Lengkap Gudang / Toko
            </Label>
            <Textarea
              id="origin-address"
              rows={3}
              value={originAddress}
              onChange={(e) => setOriginAddress(e.target.value)}
              disabled={isBusy}
              placeholder="Masukkan jalan, RT/RW, kelurahan, kecamatan, kota/kabupaten"
              className="resize-none rounded-none border-border bg-card px-3.5 py-2.5 text-base text-foreground placeholder:text-placeholder focus-visible:border-primary focus-visible:ring-0"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label
              htmlFor="origin-postal-code"
              className="text-base font-medium text-foreground"
            >
              Kode Pos
            </Label>
            <Input
              id="origin-postal-code"
              type="text"
              inputMode="numeric"
              maxLength={5}
              value={originPostalCode}
              onChange={(e) =>
                setOriginPostalCode(
                  e.target.value.replace(/\D/g, "").slice(0, 5)
                )
              }
              disabled={isBusy}
              placeholder="Contoh: 43187"
              className="h-11 rounded-none border-border bg-card px-3.5 text-base text-foreground placeholder:text-placeholder tabular-nums focus-visible:border-primary focus-visible:ring-0"
            />
            <p className="text-caption text-muted-foreground">
              Digunakan sebagai alamat asal untuk perhitungan ongkir dan pickup
              kurir Biteship.
            </p>
          </div>
        </section>

        {/* Section 3: Metode Pembayaran */}
        <section className="flex flex-col gap-3 border border-border bg-card p-4">
          <div className="flex items-center gap-2 border-b border-divider pb-2.5">
            <CreditCard className="h-4 w-4 text-accent" strokeWidth={1.75} />
            <h2 className="text-h3 font-semibold text-foreground">
              Metode Pembayaran
            </h2>
          </div>

          {paymentMethods.length === 0 ? (
            <p className="text-caption text-muted-foreground">
              Belum ada data metode pembayaran di database.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-divider">
              {paymentMethods.map((method) => {
                const key = method.id || method.code;
                const isToggling = togglingPaymentId === key;

                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-base font-medium text-foreground">
                        {method.label || method.name || method.code}
                      </span>
                      <span className="truncate font-mono text-caption text-muted-foreground">
                        {method.code}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={cn(
                          "px-2 py-0.5 text-caption font-medium",
                          method.is_active
                            ? "bg-status-success-bg text-status-success-text"
                            : "bg-secondary text-muted-foreground"
                        )}
                      >
                        {method.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                      <BannerToggleSwitch
                        checked={method.is_active}
                        onCheckedChange={(checked) =>
                          void handleTogglePaymentMethod(method, checked)
                        }
                        disabled={isBusy || isToggling}
                        ariaLabel={`Aktifkan atau nonaktifkan ${method.label || method.name || method.code}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 4: Akun Admin */}
        <section className="flex flex-col gap-4 border border-border bg-card p-4">
          <div className="flex items-center gap-2 border-b border-divider pb-2.5">
            <User className="h-4 w-4 text-accent" strokeWidth={1.75} />
            <h2 className="text-h3 font-semibold text-foreground">
              Akun Admin
            </h2>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-h3 font-medium text-primary">
                {getInitials(adminName)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-h3 font-medium text-primary">
                  {adminName}
                </p>
                <p className="truncate text-caption text-muted-foreground">
                  {adminEmail || "-"}
                </p>
              </div>
            </div>

            <span className="shrink-0 bg-secondary px-2 py-0.5 text-caption font-medium text-secondary-foreground">
              Admin
            </span>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleSignOut()}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 border border-status-action-text/30 bg-status-action-bg px-4 text-base font-medium text-status-action-text transition-colors hover:border-status-action-text disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSigningOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span>Keluar / Logout</span>
          </button>
        </section>
      </div>

      {/* Sticky Bottom Bar */}
      <footer className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md border-t border-divider bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <button
          type="submit"
          disabled={isBusy}
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-primary px-4 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" strokeWidth={1.75} />
          )}
          <span>Simpan Pengaturan</span>
        </button>
      </footer>
    </form>
  );
}
