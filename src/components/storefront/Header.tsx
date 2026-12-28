"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Heart, Search } from "lucide-react";
import Image from "next/image";

export interface HeaderProps {
  variant?: "home" | "detail" | "subpage";
  title?: string;
  backHref?: string;
  showWishlist?: boolean;
  isWishlisted?: boolean;
  onWishlistToggle?: () => void;
  onSearchClick?: () => void;
}

export function Header({
  variant = "home",
  title,
  backHref,
  showWishlist = true,
  isWishlisted = false,
  onWishlistToggle,
  onSearchClick,
}: HeaderProps) {
  const router = useRouter();

  const handleSearch = () => {
    if (onSearchClick) {
      onSearchClick();
      return;
    }
    router.push("/search");
  };

  return (
    <header
      className={
        variant === "home"
          ? "sticky top-0 z-40 h-14 w-full border-b border-divider bg-background"
          : "sticky top-0 z-40 h-14 w-full border-b border-divider bg-card"
      }
    >
      <div className="mx-auto flex h-full max-w-md items-center justify-between px-4">
        {variant === "home" ? (
          <>
            <Link href="/" className="flex items-center">
              <Image
                src="/logo.svg"
                alt="Keysha Kebaya"
                width={120}
                height={32}
                className="h-7 w-auto"
                priority
              />
            </Link>
            <button
              type="button"
              onClick={handleSearch}
              aria-label="Cari produk"
              className="flex h-9 w-9 items-center justify-center text-foreground transition-colors hover:text-muted-foreground"
            >
              <Search className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </>
        ) : (
          <>
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (backHref) {
                    router.push(backHref);
                    return;
                  }
                  if (
                    typeof window !== "undefined" &&
                    window.history.length > 1
                  ) {
                    router.back();
                  } else {
                    router.push("/pesanan");
                  }
                }}
                aria-label="Kembali"
                className="-ml-1.5 flex h-9 w-9 shrink-0 items-center justify-center text-foreground transition-colors hover:text-muted-foreground"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
              </button>
              {title ? (
                <h1 className="font-serif text-h1 font-normal truncate text-foreground">
                  {title}
                </h1>
              ) : null}
            </div>

            {variant === "detail" && showWishlist ? (
              <button
                type="button"
                onClick={onWishlistToggle}
                aria-label={
                  isWishlisted ? "Hapus dari wishlist" : "Tambah ke wishlist"
                }
                className="flex h-9 w-9 shrink-0 items-center justify-center text-foreground transition-colors hover:text-muted-foreground"
              >
                <Heart
                  className={`h-5 w-5 ${
                    isWishlisted ? "fill-primary text-primary" : ""
                  }`}
                  strokeWidth={1.5}
                />
              </button>
            ) : null}
          </>
        )}
      </div>
    </header>
  );
}
