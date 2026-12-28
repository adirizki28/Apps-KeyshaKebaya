"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUserRound, Heart, Home, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";

const NAV_ITEMS = [
  { label: "Beranda", href: "/", icon: Home },
  { label: "Wishlist", href: "/wishlist", icon: Heart },
  { label: "Keranjang", href: "/keranjang", icon: ShoppingBag },
  { label: "Akun", href: "/akun", icon: CircleUserRound },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const { totalItems } = useCart();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/pesanan") ||
    pathname.startsWith("/cara-pemesanan") ||
    pathname.startsWith("/ketentuan-retur") ||
    pathname.startsWith("/akun/ubah-profil")
  ) {
    return null;
  }

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-0 left-0 right-0 z-40 h-[calc(4rem+env(safe-area-inset-bottom))] border-t border-divider bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex h-full max-w-md items-center justify-between gap-2 px-3">
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          const showCartBadge =
            href === "/keranjang" && mounted && totalItems > 0;

          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              aria-label={label}
              className={
                isActive
                  ? "relative flex items-center gap-2.5 bg-foreground px-5 py-2.5 text-background transition-all duration-200"
                  : "relative flex items-center justify-center p-3 text-muted-foreground transition-all duration-200 hover:text-foreground"
              }
            >
              <span className="relative inline-flex shrink-0 overflow-visible">
                <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                {showCartBadge ? (
                  <span
                    className={
                      isActive
                        ? "absolute -top-2 -right-2.5 flex min-w-[16px] items-center justify-center bg-accent px-1 py-0.5 text-label leading-none font-semibold text-primary-foreground"
                        : "absolute -top-2 -right-2.5 flex min-w-[16px] items-center justify-center bg-primary px-1 py-0.5 text-label leading-none font-semibold text-primary-foreground"
                    }
                  >
                    {totalItems > 99 ? "99+" : totalItems}
                  </span>
                ) : null}
              </span>
              {isActive ? (
                <span className="text-xs font-medium">{label}</span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
