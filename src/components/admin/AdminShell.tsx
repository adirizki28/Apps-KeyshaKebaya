"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

const TITLE_MAP: Array<{ match: (p: string) => boolean; title: string }> = [
  { match: (p) => p === "/admin", title: "Ringkasan" },
  { match: (p) => p.startsWith("/admin/produk/tambah"), title: "Tambah Produk" },
  { match: (p) => p.startsWith("/admin/produk"), title: "Produk" },
  { match: (p) => p.startsWith("/admin/pesanan"), title: "Pesanan" },
  { match: (p) => p.startsWith("/admin/banner"), title: "Banner Promo" },
  { match: (p) => p.startsWith("/admin/voucher"), title: "Voucher" },
  { match: (p) => p.startsWith("/admin/pelanggan"), title: "Pelanggan" },
  { match: (p) => p.startsWith("/admin/laporan"), title: "Laporan" },
  { match: (p) => p.startsWith("/admin/pengaturan"), title: "Pengaturan" },
];

export function AdminShell({
  adminName,
  adminAvatarUrl,
  children,
}: {
  adminName: string;
  adminAvatarUrl?: string | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const pageTitle =
    TITLE_MAP.find((entry) => entry.match(pathname))?.title ?? "Admin";

  return (
    <div className="relative mx-auto min-h-screen w-full max-w-md overflow-x-hidden bg-card text-foreground">
      <AdminHeader
        title={pageTitle}
        onMenuClick={() => setSidebarOpen(true)}
      />
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        adminName={adminName}
        adminAvatarUrl={adminAvatarUrl}
      />
      <main className="px-4 py-4">{children}</main>
    </div>
  );
}
