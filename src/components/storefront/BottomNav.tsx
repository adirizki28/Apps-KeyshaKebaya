"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUserRound, Heart, Home, ShoppingBag } from "lucide-react";

const NAV_ITEMS = [
  { label: "Beranda", href: "/", icon: Home },
  { label: "Wishlist", href: "/wishlist", icon: Heart },
  { label: "Keranjang", href: "/keranjang", icon: ShoppingBag },
  { label: "Akun", href: "/akun", icon: CircleUserRound },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  if (pathname.startsWith("/checkout") || pathname.startsWith("/pesanan")) {
    return null;
  }

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-divider bg-background"
    >
      <div className="mx-auto flex h-full max-w-md items-center justify-between gap-2 px-3">
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              aria-label={label}
              className={
                isActive
                  ? "flex items-center gap-2.5 bg-foreground px-5 py-2.5 text-background transition-all duration-200"
                  : "flex items-center justify-center p-3 text-muted-foreground transition-all duration-200 hover:text-foreground"
              }
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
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
