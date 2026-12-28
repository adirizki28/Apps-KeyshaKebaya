"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  FileText,
  Headset,
  HelpCircle,
  Loader2,
  MapPinCheck,
  Package,
  PackageCheck,
  Truck,
  User,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buildWhatsAppUrl } from "@/lib/order-utils";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type {
  OrderStatus,
  Profile,
  ProfileGender,
  StoreSettings,
} from "@/types/database";

interface StatusCounts {
  pending: number;
  processing: number;
  shipped: number;
  delivered: number;
}

const EMPTY_COUNTS: StatusCounts = {
  pending: 0,
  processing: 0,
  shipped: 0,
  delivered: 0,
};

export default function AkunPage() {
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userMetaName, setUserMetaName] = useState<string>("");
  const [userMetaPhone, setUserMetaPhone] = useState<string>("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [counts, setCounts] = useState<StatusCounts>(EMPTY_COUNTS);
  const [whatsappNumber, setWhatsappNumber] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editBirthDate, setEditBirthDate] = useState("");
  const [editGender, setEditGender] = useState<ProfileGender | "">("");
  const [maxBirthDate, setMaxBirthDate] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const [infoModal, setInfoModal] = useState<"cara" | "syarat" | null>(null);

  const loadAccount = useCallback(async () => {
    setIsLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login?next=/akun");
        return;
      }

      setUserId(user.id);
      setUserEmail(user.email ?? null);

      const [profileApiRes, ordersApiRes, settingsRes] = await Promise.all([
        fetch("/api/profile", { cache: "no-store" }),
        fetch("/api/orders", { cache: "no-store" }),
        supabase
          .from("store_settings")
          .select("whatsapp_number")
          .limit(1)
          .maybeSingle(),
      ]);

      const fetchedProfile = profileApiRes.ok
        ? (((await profileApiRes.json()) as { profile?: Profile | null })
            .profile ?? null)
        : null;
      setProfile(fetchedProfile);

      const metaFullName =
        typeof user.user_metadata?.full_name === "string"
          ? user.user_metadata.full_name
          : "";
      const metaPhone =
        typeof user.user_metadata?.phone === "string"
          ? user.user_metadata.phone
          : "";

      setUserMetaName(metaFullName);
      setUserMetaPhone(metaPhone);
      setEditName(fetchedProfile?.full_name || metaFullName);
      setEditPhone(fetchedProfile?.phone || metaPhone);
      setEditBirthDate(
        fetchedProfile?.birth_date
          ? String(fetchedProfile.birth_date).slice(0, 10)
          : ""
      );
      setEditGender(
        fetchedProfile?.gender === "female" || fetchedProfile?.gender === "male"
          ? fetchedProfile.gender
          : ""
      );

      const nextCounts: StatusCounts = { ...EMPTY_COUNTS };
      if (ordersApiRes.ok) {
        const ordersJson = (await ordersApiRes.json()) as {
          orders?: Array<{ status: OrderStatus | string }>;
        };
        for (const row of ordersJson.orders ?? []) {
          const s = String(row.status).toLowerCase();
          if (s === "pending" || s === "unpaid" || s === "belum bayar") {
            nextCounts.pending += 1;
          } else if (s === "paid" || s === "processing" || s === "dikemas") {
            nextCounts.processing += 1;
          } else if (s === "shipped" || s === "dikirim") {
            nextCounts.shipped += 1;
          } else if (s === "delivered" || s === "completed" || s === "selesai") {
            nextCounts.delivered += 1;
          }
        }
      }
      setCounts(nextCounts);

      const settings = settingsRes.data as Pick<
        StoreSettings,
        "whatsapp_number"
      > | null;
      setWhatsappNumber(settings?.whatsapp_number ?? null);
    } catch {
      toast.error("Gagal memuat data profil.");
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    setMaxBirthDate(new Date().toISOString().slice(0, 10));
    void loadAccount();
  }, [loadAccount]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    const trimmedName = editName.trim();
    const trimmedPhone = editPhone.trim();

    if (!trimmedName) {
      toast.error("Nama lengkap wajib diisi.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: trimmedName,
          phone: trimmedPhone || null,
          birth_date: editBirthDate || null,
          gender: editGender || null,
        }),
      });
      const json = (await res.json()) as {
        profile?: Profile;
        error?: string;
      };

      if (!res.ok || !json.profile) {
        toast.error(`Gagal menyimpan profil: ${json.error ?? "Terjadi kesalahan."}`);
        return;
      }

      setProfile((prev) => ({
        id: userId,
        full_name: json.profile!.full_name,
        phone: json.profile!.phone,
        avatar_url: prev?.avatar_url ?? null,
        birth_date: json.profile!.birth_date ?? null,
        gender: (json.profile!.gender ?? null) as ProfileGender | null,
      }));
      setEditOpen(false);
      toast.success("Profil berhasil diperbarui.");
    } catch {
      toast.error("Terjadi kesalahan saat menyimpan profil.");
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
      toast.error("Gagal keluar dari akun.");
      setIsSigningOut(false);
    }
  };

  const displayName =
    profile?.full_name || userMetaName || userEmail || "Pengguna";
  const displaySubline = profile?.phone || userMetaPhone || userEmail || null;
  const adminWaUrl = buildWhatsAppUrl(
    whatsappNumber,
    "Halo Admin Keysha Kebaya, saya ingin bertanya mengenai pesanan saya."
  );

  const orderStatusLinks = [
    {
      label: "Belum Bayar",
      href: "/pesanan?status=pending",
      icon: Wallet,
      count: counts.pending,
    },
    {
      label: "Dikemas",
      href: "/pesanan?status=processing",
      icon: Package,
      count: counts.processing,
    },
    {
      label: "Dikirim",
      href: "/pesanan?status=shipped",
      icon: Truck,
      count: counts.shipped,
    },
    {
      label: "Selesai",
      href: "/pesanan?status=delivered",
      icon: PackageCheck,
      count: counts.delivered,
    },
  ];

  return (
    <div className="mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden bg-card text-foreground">
      {/* Scroll Area: Profil + Pesanan + Aktivitas + Bantuan */}
      <div className="flex-1 min-h-0 overflow-y-auto">
      {/* Header Profil */}
      <div className="bg-background px-4 pt-12 pb-6">
        {isLoading ? (
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-11 animate-pulse bg-muted" />
              <div className="flex flex-col gap-1.5">
                <div className="h-4 w-32 animate-pulse bg-muted" />
                <div className="h-3 w-24 animate-pulse bg-muted" />
              </div>
            </div>
            <div className="h-9 w-16 animate-pulse bg-muted" />
          </div>
        ) : (
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden bg-secondary text-primary">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-5 w-5" strokeWidth={1.5} />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-h3 font-medium text-foreground">
                  {displayName}
                </p>
                {displaySubline ? (
                  <p className="truncate text-caption text-muted-foreground">
                    {displaySubline}
                  </p>
                ) : null}
              </div>
            </div>

            <Link
              href="/akun/ubah-profil"
              className="shrink-0 bg-primary px-5 py-2 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
            >
              Ubah
            </Link>
          </div>
        )}
      </div>

      {/* Konten Utama */}
      <div className="flex flex-col gap-6 px-4 py-6">
        {/* Pesanan Saya */}
        <section className="flex flex-col gap-4 border-b border-divider pb-6">
          <div className="flex items-center justify-between">
            <h2 className="text-h3 font-medium text-primary">Pesanan Saya</h2>
            <Link
              href="/pesanan"
              className="flex items-center gap-1 text-base font-normal text-primary transition-colors hover:text-muted-foreground"
            >
              <span>Riwayat Pesanan</span>
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {orderStatusLinks.map(({ label, href, icon: Icon, count }) => (
              <Link
                key={label}
                href={href}
                className="relative flex flex-col items-center gap-2 py-2 text-center transition-opacity hover:opacity-75"
              >
                <div className="relative flex size-8 items-center justify-center text-primary">
                  <Icon className="h-6 w-6" strokeWidth={1.5} />
                  {count > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 flex min-w-[18px] items-center justify-center bg-status-action-bg px-1.5 py-0.5 text-label font-semibold text-status-action-text">
                      {count}
                    </span>
                  ) : null}
                </div>
                <span className="text-caption font-normal text-primary">
                  {label}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Aktivitas & Belanja */}
        <section className="flex flex-col gap-3 border-b border-divider pb-6">
          <h2 className="text-h3 font-normal text-placeholder">
            Aktivitas &amp; Belanja
          </h2>

          <Link
            href="/checkout/alamat?mode=manage"
            className="flex items-center justify-between py-2 text-primary transition-opacity hover:opacity-75"
          >
            <div className="flex items-center gap-3">
              <MapPinCheck className="h-5 w-5" strokeWidth={1.5} />
              <span className="text-base font-normal">Alamat Tersimpan</span>
            </div>
            <ChevronRight
              className="h-4 w-4 text-placeholder"
              strokeWidth={1.5}
            />
          </Link>
        </section>

        {/* Bantuan & Info Toko */}
        <section className="flex flex-col gap-3">
          <h2 className="text-h3 font-normal text-placeholder">
            Bantuan &amp; Info Toko
          </h2>

          {adminWaUrl ? (
            <a
              href={adminWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between py-2 text-primary transition-opacity hover:opacity-75"
            >
              <div className="flex items-center gap-3">
                <Headset className="h-5 w-5" strokeWidth={1.5} />
                <span className="text-base font-normal">Hubungi Admin</span>
              </div>
              <ChevronRight
                className="h-4 w-4 text-placeholder"
                strokeWidth={1.5}
              />
            </a>
          ) : (
            <button
              type="button"
              onClick={() =>
                toast.info("Nomor WhatsApp admin belum diatur di toko.")
              }
              className="flex cursor-pointer items-center justify-between py-2 text-left text-primary transition-opacity hover:opacity-75"
            >
              <div className="flex items-center gap-3">
                <Headset className="h-5 w-5" strokeWidth={1.5} />
                <span className="text-base font-normal">Hubungi Admin</span>
              </div>
              <ChevronRight
                className="h-4 w-4 text-placeholder"
                strokeWidth={1.5}
              />
            </button>
          )}

          <Link
            href="/cara-pemesanan"
            className="flex items-center justify-between py-2 text-primary transition-opacity hover:opacity-75"
          >
            <div className="flex items-center gap-3">
              <HelpCircle className="h-5 w-5" strokeWidth={1.5} />
              <span className="text-base font-normal">Cara Pemesanan</span>
            </div>
            <ChevronRight
              className="h-4 w-4 text-placeholder"
              strokeWidth={1.5}
            />
          </Link>

          <Link
            href="/ketentuan-retur"
            className="flex items-center justify-between py-2 text-primary transition-opacity hover:opacity-75"
          >
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5" strokeWidth={1.5} />
              <span className="text-base font-normal">
                Syarat, Ketentuan &amp; Kebijakan Retur
              </span>
            </div>
            <ChevronRight
              className="h-4 w-4 text-placeholder"
              strokeWidth={1.5}
            />
          </Link>
        </section>
      </div>
      </div>

      {/* Tombol Keluar (Sticky tepat di atas BottomNav) */}
      <div className="shrink-0 border-t border-divider bg-card pb-[calc(4rem+env(safe-area-inset-bottom))]">
        <div className="px-4 py-3 text-center">
          <button
            type="button"
            disabled={isSigningOut}
            onClick={() => void handleSignOut()}
            className="w-full cursor-pointer px-4 py-2 text-base font-normal text-primary transition-opacity hover:opacity-70 disabled:opacity-50"
          >
            {isSigningOut ? "Keluar..." : "Keluar"}
          </button>
        </div>
      </div>

      {/* Dialog Edit Profil */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-sm rounded-none border-border bg-card p-5 text-foreground">
          <DialogHeader>
            <DialogTitle className="font-serif text-h1 font-normal text-foreground">
              Ubah Profil
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveProfile} className="flex flex-col gap-4 pt-2">
            <div className="flex flex-col gap-1">
              <Label
                htmlFor="edit_full_name"
                className="text-base font-normal text-primary"
              >
                Nama Lengkap
              </Label>
              <Input
                id="edit_full_name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Masukkan nama lengkap"
                required
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="edit_phone"
                className="text-base font-normal text-primary"
              >
                No. HP
              </Label>
              <Input
                id="edit_phone"
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="Masukkan nomor HP"
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="edit_birth_date"
                className="text-base font-normal text-primary"
              >
                Tanggal Lahir
              </Label>
              <Input
                id="edit_birth_date"
                type="date"
                value={editBirthDate}
                max={maxBirthDate}
                onChange={(e) => setEditBirthDate(e.target.value)}
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-base font-normal text-primary">
                Jenis Kelamin
              </Label>
              <div
                role="radiogroup"
                aria-label="Jenis Kelamin"
                className="grid grid-cols-2 gap-2"
              >
                {(
                  [
                    { value: "female", label: "Perempuan" },
                    { value: "male", label: "Laki-laki" },
                  ] as const
                ).map((opt) => {
                  const selected = editGender === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setEditGender(opt.value)}
                      className={cn(
                        "flex h-10 cursor-pointer items-center justify-center border px-3 text-base font-normal transition-colors",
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

            <button
              type="submit"
              disabled={isSaving}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                "Simpan Perubahan"
              )}
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Info Toko */}
      <Dialog
        open={infoModal !== null}
        onOpenChange={(open) => {
          if (!open) setInfoModal(null);
        }}
      >
        <DialogContent className="max-w-sm rounded-none border-border bg-card p-5 text-foreground">
          <DialogHeader>
            <DialogTitle className="font-serif text-h1 font-normal text-foreground">
              {infoModal === "cara"
                ? "Cara Pemesanan"
                : "Syarat, Ketentuan & Kebijakan Retur"}
            </DialogTitle>
          </DialogHeader>

          {infoModal === "cara" ? (
            <ol className="flex list-decimal flex-col gap-2 pl-4 text-base text-muted-foreground">
              <li>Pilih kain kebaya favorit dari Beranda atau Katalog.</li>
              <li>Tentukan jumlah panel lalu klik &ldquo;+ Keranjang&rdquo;.</li>
              <li>Lanjutkan ke Checkout, isi alamat pengiriman dan pilih kurir.</li>
              <li>Pilih metode pembayaran (QRIS / SeaBank) dan selesaikan pembayaran.</li>
              <li>Pesanan Anda akan segera dikemas dan dikirim ke alamat tujuan.</li>
            </ol>
          ) : (
            <div className="flex flex-col gap-2 text-base text-muted-foreground">
              <p>
                Retur atau penukaran hanya berlaku untuk produk yang cacat produksi
                atau salah kirim motif, dengan menyertakan video unboxing maksimal
                2×24 jam setelah paket diterima.
              </p>
              <p>
                Perbedaan warna tipis dapat terjadi akibat pencahayaan foto dan
                pengaturan layar perangkat Anda.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
