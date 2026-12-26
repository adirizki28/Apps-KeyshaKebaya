import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Flame } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Header } from "@/components/storefront/Header";
import {
  HeroBanner,
  HeroBannerSkeleton,
} from "@/components/storefront/HeroBanner";
import { CategoryFilter } from "@/components/storefront/CategoryFilter";
import { ProductCard } from "@/components/storefront/ProductCard";
import { ProductCardSkeleton } from "@/components/storefront/ProductCardSkeleton";
import type { Category, Product } from "@/types/database";

function CategoryFilterSkeleton() {
  return (
    <div className="flex w-full items-center gap-2 overflow-hidden" aria-hidden="true">
      <div className="h-6 w-14 shrink-0 animate-pulse bg-muted" />
      <div className="h-6 w-20 shrink-0 animate-pulse bg-muted" />
      <div className="h-6 w-12 shrink-0 animate-pulse bg-muted" />
      <div className="h-6 w-16 shrink-0 animate-pulse bg-muted" />
    </div>
  );
}

async function CategoryFilterLoader() {
  await connection();
  const supabase = await createClient();
  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  return <CategoryFilter categories={(categories as Category[]) ?? []} />;
}

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

async function ProductGrid({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ kategori?: string | string[] }>;
}) {
  await connection();
  const params = await searchParamsPromise;
  const rawCategory = Array.isArray(params.kategori)
    ? params.kategori[0]
    : params.kategori;
  const kategoriSlug = rawCategory?.trim() ?? "";

  const supabase = await createClient();
  let products: Product[] = [];
  let errorMessage: string | null = null;

  if (kategoriSlug) {
    const { data: categoryRow } = await supabase
      .from("categories")
      .select("name, slug")
      .eq("slug", kategoriSlug)
      .eq("is_active", true)
      .maybeSingle();

    let query = supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (categoryRow?.name) {
      query = query.or(
        `category.ilike.${categoryRow.name},category.ilike.${kategoriSlug}`
      );
    } else {
      query = query.ilike("category", kategoriSlug);
    }

    const { data, error } = await query;
    if (error) {
      errorMessage = error.message;
    } else {
      products = (data as Product[]) ?? [];
    }
  } else {
    const { data: popularData, error: popularError } = await supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .eq("is_popular", true)
      .order("created_at", { ascending: false });

    if (popularError) {
      errorMessage = popularError.message;
    } else if (popularData && popularData.length > 0) {
      products = popularData as Product[];
    } else {
      const { data: allData, error: allError } = await supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (allError) {
        errorMessage = allError.message;
      } else {
        products = (allData as Product[]) ?? [];
      }
    }
  }

  if (errorMessage) {
    return (
      <div className="py-6 text-center text-base text-status-action-text">
        Gagal memuat produk: {errorMessage}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="py-8 text-center text-base text-muted-foreground">
        {kategoriSlug
          ? "Belum ada produk pada kategori ini."
          : "Belum ada produk. Pastikan data produk sudah ditambahkan di Supabase."}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string | string[] }>;
}) {
  return (
    <div className="mx-auto min-h-screen max-w-md bg-background text-foreground">
      <Header variant="home" />

      <div className="flex flex-col gap-6 pt-2">
        <Suspense fallback={<HeroBannerSkeleton />}>
          <HeroBanner />
        </Suspense>

        <div className="flex flex-col gap-4 px-4">
          <Suspense fallback={<CategoryFilterSkeleton />}>
            <CategoryFilterLoader />
          </Suspense>

          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Flame
                  className="h-4 w-4 shrink-0 text-status-action-text"
                  strokeWidth={1.75}
                />
                <h2 className="text-h3 font-bold text-foreground">
                  Paling Populer
                </h2>
              </div>
              <Link
                href="/katalog"
                className="px-2 py-1 text-base font-normal text-foreground transition-colors hover:text-muted-foreground"
              >
                Lihat Semua
              </Link>
            </div>

            <Suspense fallback={<ProductGridSkeleton />}>
              <ProductGrid searchParamsPromise={searchParams} />
            </Suspense>
          </section>
        </div>
      </div>
    </div>
  );
}
