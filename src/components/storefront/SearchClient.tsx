"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Search, X } from "lucide-react";
import {
  ProductCard,
  ProductCardSkeleton,
} from "@/components/storefront/ProductCard";
import { createClient } from "@/lib/supabase/client";
import type { Product } from "@/types/database";

const SUGGESTED_KEYWORDS = [
  "Semi Francis",
  "Tile",
  "Chantilly",
  "Army",
  "Sage",
  "Maroon",
];

function sanitizePostgrestPattern(input: string): string {
  return input.replace(/[,()*]/g, " ").trim();
}

export function SearchClient() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Auto-focus input saat halaman dibuka
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const updateQuery = (nextValue: string) => {
    setQuery(nextValue);
    const trimmed = sanitizePostgrestPattern(nextValue);
    if (!trimmed) {
      setResults([]);
      setHasSearched(false);
      setIsLoading(false);
      setErrorMessage(null);
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
  };

  // Debounce pencarian 300ms ke Supabase
  useEffect(() => {
    const trimmed = sanitizePostgrestPattern(query);
    if (!trimmed) return;

    let active = true;

    const timer = setTimeout(async () => {
      try {
        const supabase = createClient();
        const pattern = `%${trimmed}%`;

        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("is_active", true)
          .or(
            `name.ilike.${pattern},category.ilike.${pattern},color.ilike.${pattern},motif_code.ilike.${pattern}`
          )
          .order("created_at", { ascending: false });

        if (!active) return;

        if (error) {
          setErrorMessage("Gagal mencari produk. Silakan coba lagi.");
          setResults([]);
        } else {
          setResults((data as Product[]) ?? []);
        }
        setHasSearched(true);
      } catch {
        if (!active) return;
        setErrorMessage("Terjadi kesalahan saat menghubungi server.");
        setResults([]);
        setHasSearched(true);
      } finally {
        if (active) setIsLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const handleClearOrClose = () => {
    if (query.length > 0) {
      updateQuery("");
      inputRef.current?.focus();
      return;
    }
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-background text-foreground">
      {/* Sticky Search Header */}
      <header className="sticky top-0 z-40 border-b border-divider bg-background">
        <div className="flex h-14 items-center gap-2 px-4">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                router.back();
              } else {
                router.push("/");
              }
            }}
            aria-label="Kembali"
            className="-ml-1.5 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center text-foreground transition-colors hover:text-muted-foreground"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
          </button>

          <div className="relative flex h-10 flex-1 items-center border border-border bg-card focus-within:border-primary">
            <Search
              className="pointer-events-none ml-3 h-4 w-4 shrink-0 text-placeholder"
              strokeWidth={1.75}
            />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => updateQuery(e.target.value)}
              placeholder="Cari produk, kategori, warna..."
              autoFocus
              aria-label="Cari produk"
              className="h-full w-full bg-transparent px-2.5 text-[16px] leading-normal text-foreground outline-none placeholder:text-placeholder [&::-webkit-search-cancel-button]:hidden"
            />
            <button
              type="button"
              onClick={handleClearOrClose}
              aria-label={query.length > 0 ? "Hapus pencarian" : "Tutup pencarian"}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="px-4 py-4">
        {!query.trim() ? (
          <div className="flex flex-col gap-3">
            <p className="text-caption font-medium text-muted-foreground">
              Kata Kunci Populer
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_KEYWORDS.map((keyword) => (
                <button
                  key={keyword}
                  type="button"
                  onClick={() => {
                    updateQuery(keyword);
                    inputRef.current?.focus();
                  }}
                  className="cursor-pointer border border-border bg-card px-3 py-1.5 text-base font-normal text-primary transition-colors hover:border-primary hover:bg-secondary"
                >
                  {keyword}
                </button>
              ))}
            </div>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-2 gap-3" aria-label="Memuat hasil pencarian">
            {Array.from({ length: 4 }).map((_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        ) : errorMessage ? (
          <div className="border border-destructive bg-status-action-bg px-4 py-3 text-center text-base text-status-action-text">
            {errorMessage}
          </div>
        ) : hasSearched && results.length === 0 ? (
          <div className="flex flex-col items-center gap-4 border border-dashed border-border bg-card px-4 py-14 text-center">
            <Search
              className="h-9 w-9 text-placeholder"
              strokeWidth={1.25}
            />
            <div className="flex flex-col gap-1">
              <p className="text-h3 font-medium text-primary">
                Produk tidak ditemukan
              </p>
              <p className="text-base text-muted-foreground">
                Coba kata kunci lain seperti &lsquo;Semi Francis&rsquo; atau
                &lsquo;Army&rsquo;.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {SUGGESTED_KEYWORDS.slice(0, 4).map((keyword) => (
                <button
                  key={keyword}
                  type="button"
                  onClick={() => {
                    updateQuery(keyword);
                    inputRef.current?.focus();
                  }}
                  className="cursor-pointer border border-border bg-background px-3 py-1 text-caption font-medium text-primary transition-colors hover:border-primary"
                >
                  {keyword}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-caption text-muted-foreground tabular-nums">
              Menampilkan {results.length} produk untuk &ldquo;{query.trim()}
              &rdquo;
            </p>
            <div className="grid grid-cols-2 gap-3">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
