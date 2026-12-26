"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/database";

export interface CategoryFilterProps {
  categories: Category[];
}

export function CategoryFilter({ categories }: CategoryFilterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const activeSlug = searchParams.get("kategori") ?? "";

  const handleSelect = (slug: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!slug) {
      params.delete("kategori");
    } else {
      params.set("kategori", slug);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return (
    <div
      role="tablist"
      aria-label="Filter kategori produk"
      className="flex w-full items-center gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeSlug === ""}
        onClick={() => handleSelect("")}
        className={cn(
          "shrink-0 cursor-pointer whitespace-nowrap px-2 py-1 text-base font-normal transition-colors",
          activeSlug === ""
            ? "bg-foreground text-background"
            : "bg-transparent text-foreground hover:text-muted-foreground"
        )}
      >
        Semua
      </button>

      {categories.map((category) => {
        const isActive = activeSlug === category.slug;
        return (
          <button
            key={category.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => handleSelect(category.slug)}
            className={cn(
              "shrink-0 cursor-pointer whitespace-nowrap px-2 py-1 text-base font-normal transition-colors",
              isActive
                ? "bg-foreground text-background"
                : "bg-transparent text-foreground hover:text-muted-foreground"
            )}
          >
            {category.name}
          </button>
        );
      })}
    </div>
  );
}
