"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { cn, formatRupiah } from "@/lib/utils";
import type { Product } from "@/types/database";

export interface ProductInfoProps {
  product: Product;
}

const DESCRIPTION_PREVIEW_LENGTH = 100;

export function ProductInfo({ product }: ProductInfoProps) {
  const [expanded, setExpanded] = useState(false);

  const isReadyStock = product.stock > 0;
  const description = product.description?.trim() ?? "";
  const isLongDescription = description.length > DESCRIPTION_PREVIEW_LENGTH;

  const displayedDescription =
    !isLongDescription || expanded
      ? description
      : `${description.slice(0, DESCRIPTION_PREVIEW_LENGTH).trimEnd()} ....`;

  return (
    <div className="flex w-full flex-col gap-5 bg-card px-4 py-6">
      {/* Nama, Sub-info, Harga & Badge Stok */}
      <div className="flex w-full flex-col gap-4">
        <div className="flex w-full flex-col gap-2">
          <h2 className="text-h2 font-normal text-foreground">
            {product.name}
          </h2>
          <div className="flex items-center gap-1 text-base font-normal text-placeholder">
            <span>1 Panel (1,5×2,5m)</span>
            <span
              className="size-1 shrink-0 bg-divider"
              aria-hidden="true"
            />
            <span>1 Kebaya</span>
          </div>
        </div>

        <div className="flex w-full items-center justify-between gap-2">
          <p className="text-h2 font-normal text-foreground">
            {formatRupiah(product.price)}
          </p>
          <Badge
            className={cn(
              "h-auto rounded-none border-0 px-2 py-1 text-label font-semibold",
              isReadyStock
                ? "bg-status-info-bg text-status-info-text"
                : "bg-status-action-bg text-status-action-text"
            )}
          >
            {isReadyStock ? "Ready Stock" : "Habis"}
          </Badge>
        </div>
      </div>

      {/* Deskripsi & Ukuran/Berat */}
      <div className="flex w-full flex-col gap-4">
        {description ? (
          <div className="text-base font-normal text-muted-foreground">
            <p className="inline">{displayedDescription}</p>
            {isLongDescription ? (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="ml-2 inline cursor-pointer font-normal text-primary underline-offset-2 hover:underline"
              >
                {expanded ? "Sembunyikan" : "Selengkapnya"}
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="flex w-full flex-col gap-2">
          <h3 className="text-h3 font-medium text-primary">
            Ukuran &amp; Berat
          </h3>

          <div className="flex w-full flex-col">
            <div className="flex items-center justify-between border-b border-divider py-2 text-base font-normal">
              <span className="text-muted-foreground">Lebar</span>
              <span className="text-primary">1.5 Meter</span>
            </div>
            <div className="flex items-center justify-between border-b border-divider py-2 text-base font-normal">
              <span className="text-muted-foreground">Panjang</span>
              <span className="text-primary">2.5 Meter</span>
            </div>
            <div className="flex items-center justify-between border-b border-divider py-2 text-base font-normal">
              <span className="text-muted-foreground">Berat 1 panel</span>
              <span className="text-primary">{product.weight_grams} gr</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
