"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Filter, PackageOpen, Pencil, Plus, Search } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { cn, formatRupiah } from "@/lib/utils";
import type { Product } from "@/types/database";

type ProdukTab = "all" | "active" | "low" | "out";

const TABS: Array<{ key: ProdukTab; label: string }> = [
  { key: "all", label: "Semua" },
  { key: "active", label: "Aktif" },
  { key: "low", label: "Stok Menipis" },
  { key: "out", label: "Habis" },
];

export function AdminProdukClient({ products }: { products: Product[] }) {
  const [activeTab, setActiveTab] = useState<ProdukTab>("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "stock_asc" | "price_asc">(
    "newest"
  );
  const [showSort, setShowSort] = useState(false);

  const activeCount = useMemo(
    () => products.filter((p) => p.is_active).length,
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = products.filter((product) => {
      if (activeTab === "active" && !product.is_active) return false;
      if (activeTab === "low" && (product.stock > 5 || product.stock <= 0))
        return false;
      if (activeTab === "out" && product.stock > 0) return false;

      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.color.toLowerCase().includes(q) ||
        product.motif_code.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q)
      );
    });

    if (sortBy === "stock_asc") {
      return [...list].sort((a, b) => a.stock - b.stock);
    }
    if (sortBy === "price_asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    return list;
  }, [products, activeTab, search, sortBy]);

  return (
    <div className="flex flex-col pb-8">
      <AdminPageHeader
        title="Produk"
        action={
          <Link
            href="/admin/produk/tambah"
            className="flex h-9 items-center gap-1.5 bg-primary px-4 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            <span>Produk</span>
          </Link>
        }
      >
        <div className="flex flex-col gap-3">
          {/* Search Bar + Filter */}
          <div className="relative flex items-center gap-2">
            <div className="relative flex flex-1 items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-placeholder"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari Nama Motif / Warna..."
                className="h-11 w-full rounded-none border border-border bg-card pr-3 pl-9 text-base text-foreground outline-none transition-colors placeholder:text-placeholder focus:border-primary"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowSort((prev) => !prev)}
              aria-label="Urutkan produk"
              className={cn(
                "flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center border transition-colors",
                showSort || sortBy !== "newest"
                  ? "border-primary bg-background text-primary"
                  : "border-border bg-card text-accent hover:bg-background"
              )}
            >
              <Filter className="h-4 w-4" strokeWidth={1.75} />
            </button>

            {showSort ? (
              <div className="absolute top-12 right-0 z-30 flex w-44 flex-col border border-border bg-card">
                {[
                  { key: "newest" as const, label: "Terbaru" },
                  { key: "stock_asc" as const, label: "Stok Terdikit" },
                  { key: "price_asc" as const, label: "Harga Termurah" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setSortBy(opt.key);
                      setShowSort(false);
                    }}
                    className={cn(
                      "cursor-pointer px-3 py-2 text-left text-base",
                      sortBy === opt.key
                        ? "bg-background font-medium text-primary"
                        : "text-foreground hover:bg-background"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter status produk"
            className="flex w-full items-center gap-2.5 overflow-x-auto pt-2 pr-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const showBadge = tab.key === "active" && activeCount > 0;

              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    "relative shrink-0 cursor-pointer whitespace-nowrap px-3 py-1.5 text-base font-normal transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-background text-primary hover:bg-secondary"
                  )}
                >
                  {tab.label}
                  {showBadge ? (
                    <span className="absolute -top-2 -right-2 flex min-w-[18px] items-center justify-center bg-accent px-1 py-0.5 text-label leading-none font-semibold text-primary-foreground">
                      {activeCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </AdminPageHeader>

      {/* Daftar Kartu Produk */}
      <div className="px-4">
        {filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <PackageOpen
              className="h-10 w-10 text-placeholder"
              strokeWidth={1.25}
            />
            <p className="text-h3 font-medium text-primary">
              Belum ada produk
            </p>
            <p className="text-base text-muted-foreground">
              {search.trim()
                ? "Tidak ditemukan produk yang cocok dengan pencarian."
                : "Tambahkan produk pertama Anda melalui tombol + Produk."}
            </p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-divider">
            {filteredProducts.map((product) => {
              const thumb = product.images?.[0] ?? null;

              return (
                <div
                  key={product.id}
                  className="flex items-end justify-between gap-3 py-4"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="relative size-20 shrink-0 overflow-hidden bg-muted">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <p className="truncate text-h3 font-medium text-primary">
                        {product.name}
                      </p>
                      <p className="text-caption text-muted-foreground">
                        Stok {product.stock} Panel
                      </p>
                      <p className="text-base font-normal text-primary">
                        {formatRupiah(product.price)}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="bg-secondary px-2 py-0.5 text-label font-semibold text-secondary-foreground">
                          {product.category}
                        </span>
                        <span className="bg-secondary px-2 py-0.5 text-label font-semibold text-secondary-foreground">
                          {product.stock} Panel
                        </span>
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/admin/produk/${product.id}`}
                    aria-label={`Edit ${product.name}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center text-primary transition-opacity hover:opacity-70"
                  >
                    <Pencil className="h-5 w-5" strokeWidth={1.5} />
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
