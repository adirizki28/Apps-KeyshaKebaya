"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

export function StorefrontMain({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  // Halaman yang mengelola layout penuh atau tidak menampilkan BottomNav tidak perlu pb tambahan
  const skipGlobalBottomPadding =
    pathname.startsWith("/keranjang") ||
    pathname.startsWith("/akun") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/pesanan") ||
    pathname.startsWith("/produk") ||
    pathname.startsWith("/cara-pemesanan") ||
    pathname.startsWith("/ketentuan-retur");

  return (
    <main
      className={
        skipGlobalBottomPadding
          ? undefined
          : "pb-[calc(4.5rem+env(safe-area-inset-bottom))]"
      }
    >
      {children}
    </main>
  );
}
