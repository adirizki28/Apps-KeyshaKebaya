import { Suspense } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { cn, formatRupiah } from "@/lib/utils";
import type { Product } from "@/types/database";

export interface ProductCardProps {
  product: Product;
  unitLabel?: string;
  metadataPrimary?: string;
  metadataSecondary?: string;
  className?: string;
}

export function ProductCard({
  product,
  unitLabel = "Panel",
  metadataPrimary,
  metadataSecondary,
  className,
}: ProductCardProps) {
  const imageUrl = product.images?.[0] ?? null;
  const firstMeta = metadataPrimary ?? product.category;
  const secondMeta = metadataSecondary ?? product.color;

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

            <div className="flex items-end gap-0.75 whitespace-nowrap">
              <span className="text-base font-normal text-foreground">
                {formatRupiah(product.price)}
              </span>
              <span className="text-caption font-normal text-muted-foreground">
                / {unitLabel}
              </span>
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

interface ProductCardLoaderProps {
  productId?: string;
  slug?: string;
  unitLabel?: string;
  className?: string;
}

async function ProductCardFetcher({
  productId,
  slug,
  unitLabel,
  className,
}: ProductCardLoaderProps) {
  const supabase = await createClient();

  let query = supabase.from("products").select("*").eq("is_active", true);

  if (productId) {
    query = query.eq("id", productId);
  } else if (slug) {
    query = query.eq("slug", slug);
  } else {
    return null;
  }

  const { data, error } = await query.maybeSingle<Product>();

  if (error || !data) {
    return null;
  }

  return (
    <ProductCard
      product={data}
      unitLabel={unitLabel}
      className={className}
    />
  );
}

export function DynamicProductCard(props: ProductCardLoaderProps) {
  return (
    <Suspense fallback={<ProductCardSkeleton className={props.className} />}>
      <ProductCardFetcher {...props} />
    </Suspense>
  );
}
