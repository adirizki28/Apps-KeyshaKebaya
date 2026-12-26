"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FileText,
  LayoutGrid,
  Loader2,
  Plus,
  Settings,
  ShoppingCart,
  Tag,
  Ticket,
  TrendingUp,
  User,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export interface AdminSidebarProps {
  open: boolean;
  onClose: () => void;
  adminName: string;
  adminAvatarUrl?: string | null;
}

const MENU_GROUPS = [
  {
    title: "Ringkasan",
    items: [{ label: "Dashboard", href: "/admin", icon: TrendingUp }],
  },
  {
    title: "Manajemen Katalog & Stock",
    items: [
      { label: "Produk", href: "/admin/produk", icon: LayoutGrid },
      { label: "Tambah Produk", href: "/admin/produk/tambah", icon: Plus },
    ],
  },
  {
    title: "Pesanan",
    items: [{ label: "Pesanan", href: "/admin/pesanan", icon: ShoppingCart }],
  },
  {
    title: "Konten, Voucher & Pelanggan",
    items: [
      { label: "Banner Promo", href: "/admin/banner", icon: Tag },
      { label: "Voucher", href: "/admin/voucher", icon: Ticket },
      { label: "Pelanggan", href: "/admin/pelanggan", icon: Users },
    ],
  },
  {
    title: "Laporan Keuangan",
    items: [{ label: "Laporan", href: "/admin/laporan", icon: FileText }],
  },
  {
    title: "Pengaturan",
    items: [{ label: "Pengaturan", href: "/admin/pengaturan", icon: Settings }],
  },
] as const;

export function AdminSidebar({
  open,
  onClose,
  adminName,
  adminAvatarUrl,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-y-0 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 overflow-hidden">
      {/* Overlay gelap terkunci di dalam frame mobile */}
      <button
        type="button"
        aria-label="Tutup menu admin"
        onClick={onClose}
        className="absolute inset-0 bg-foreground/40"
      />

      {/* Drawer */}
      <aside
        aria-label="Navigasi Admin"
        className="relative z-10 flex h-full w-[78%] max-w-[300px] flex-col justify-between border-r border-divider bg-card text-foreground"
      >
        {/* Top Bar Drawer */}
        <div className="flex h-14 shrink-0 items-center gap-3 px-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup sidebar"
            className="-ml-1 flex h-9 w-9 cursor-pointer items-center justify-center text-primary transition-opacity hover:opacity-70"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
          <Image
            src="/logo.svg"
            alt="Keysha Kebaya"
            width={110}
            height={28}
            className="h-6 w-auto opacity-65"
          />
        </div>

        {/* Scrollable Menu Groups */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 py-3">
          {MENU_GROUPS.map((group) => (
            <div key={group.title} className="flex flex-col gap-1.5">
              <p className="text-caption font-normal text-accent">
                {group.title}
              </p>

              <div className="flex flex-col gap-1">
                {group.items.map(({ label, href, icon: Icon }) => {
                  const isActive =
                    href === "/admin"
                      ? pathname === "/admin"
                      : pathname === href ||
                        (href !== "/admin/produk" &&
                          pathname.startsWith(`${href}/`));

                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={onClose}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3 text-base font-normal transition-colors",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "bg-transparent text-primary hover:bg-background"
                      )}
                    >
                      <Icon className="h-5 w-5 shrink-0" strokeWidth={1.5} />
                      <span>{label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer Admin + Keluar */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-divider px-4 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden bg-secondary text-primary">
              {adminAvatarUrl ? (
                <img
                  src={adminAvatarUrl}
                  alt={adminName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-5 w-5" strokeWidth={1.5} />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-medium text-primary">
                {adminName}
              </p>
              <p className="text-caption text-accent">Admin</p>
            </div>
          </div>

          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 bg-accent px-5 py-2.5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {signingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : null}
            <span>Keluar</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
