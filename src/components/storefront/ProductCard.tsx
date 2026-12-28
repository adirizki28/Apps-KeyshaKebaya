import Link from "next/link";
import { Card } from "@/components/ui/card";
import { cn, formatRupiah } from "@/lib/utils";
import type { Product } from "@/types/database";

export interface ProductCardProps {
  product: Product;
  soldCount?: number;
  unitLabel?: string;
  metadataPrimary?: string;
  metadataSecondary?: string;
  className?: string;
}

const MIN_DISPLAYED_SOLD_COUNT = 10;

export function ProductCard({
  product,
  soldCount = 0,
  unitLabel = "Panel",
  metadataPrimary,
  metadataSecondary,
  className,
}: ProductCardProps) {
  const imageUrl = product.images?.[0] ?? null;
  const firstMeta = metadataPrimary ?? product.category;
  const secondMeta = metadataSecondary ?? product.color;
  const showSoldCount = soldCount >= MIN_DISPLAYED_SOLD_COUNT;

  return (
    <Link
      href={`/produk/${product.slug}`}
      className={cn("group block w-full focus:outline-none", className)}
    >
      <Card className="flex w-full flex-col items-start gap-0 rounded-none bg-card p-0 text-foreground ring-0">
        <div className="relative aspect-4/5 w-full shrink-0 overflow-hidden bg-muted">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-muted px-2 text-center text-caption text-placeholder">
              Tidak ada foto
            </div>
          )}
        </div>

        <div className="flex w-full flex-col items-start px-2 pt-2 pb-3">
          <div className="flex w-full flex-col items-start gap-2">
            <div className="flex w-full flex-col items-start gap-1">
              <p className="line-clamp-2 w-full text-base font-normal text-foreground">
                {product.name}
              </p>

              {(firstMeta || secondMeta) && (
                <div className="flex w-full items-center gap-1 overflow-hidden">
                  {firstMeta ? (
                    <span className="shrink-0 whitespace-nowrap text-label font-semibold text-muted-foreground">
                      {firstMeta}
                    </span>
                  ) : null}
                  {firstMeta && secondMeta ? (
                    <span
                      className="size-1 shrink-0 bg-divider"
                      aria-hidden="true"
                    />
                  ) : null}
                  {secondMeta ? (
                    <span className="truncate whitespace-nowrap text-label font-semibold text-muted-foreground">
                      {secondMeta}
                    </span>
                  ) : null}
                </div>
              )}
            </div>

            <div className="flex w-full items-end justify-between gap-1">
              <div className="flex items-end gap-[3px] whitespace-nowrap">
                <span className="text-base font-normal text-foreground">
                  {formatRupiah(product.price)}
                </span>
                <span className="text-caption font-normal text-muted-foreground">
                  / {unitLabel}
                </span>
              </div>
              {showSoldCount ? (
                <span className="shrink-0 text-label font-normal text-muted-foreground tabular-nums">
                  {soldCount} Terjual
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export function ProductCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("flex w-full flex-col items-start bg-card", className)}
      aria-hidden="true"
    >
      <div className="aspect-4/5 w-full animate-pulse bg-muted" />
      <div className="flex w-full flex-col gap-2 px-2 pt-2 pb-3">
        <div className="flex w-full flex-col gap-1">
          <div className="h-4 w-4/5 animate-pulse bg-muted" />
          <div className="h-2.5 w-3/5 animate-pulse bg-muted" />
        </div>
        <div className="h-4 w-2/3 animate-pulse bg-muted" />
      </div>
    </div>
  );
}
