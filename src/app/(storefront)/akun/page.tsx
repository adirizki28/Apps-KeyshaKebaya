"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  FileText,
  Headset,
  HelpCircle,
  MapPinCheck,
  Package,
  PackageCheck,
  Truck,
  User,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { buildWhatsAppUrl } from "@/lib/order-utils";
import { createClient } from "@/lib/supabase/client";
import type { OrderStatus, Profile, StoreSettings } from "@/types/database";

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
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userMetaName, setUserMetaName] = useState<string>("");
  const [userMetaPhone, setUserMetaPhone] = useState<string>("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [counts, setCounts] = useState<StatusCounts>(EMPTY_COUNTS);
  const [whatsappNumber, setWhatsappNumber] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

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
    void loadAccount();
  }, [loadAccount]);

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
      <div className="border-b border-divider bg-white px-4 pt-12 pb-6">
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
    </div>
  );
}
