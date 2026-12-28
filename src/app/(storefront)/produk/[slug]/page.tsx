import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Header } from "@/components/storefront/Header";
import { ProductActionBar } from "@/components/storefront/ProductActionBar";
import { ProductDetailHeader } from "@/components/storefront/ProductDetailHeader";
import { ProductGallery } from "@/components/storefront/ProductGallery";
import { ProductInfo } from "@/components/storefront/ProductInfo";
import { getProductSoldCount } from "@/lib/product-sold";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/types/database";

function ProductDetailSkeleton() {
  return (
    <div className="flex w-full flex-col" aria-hidden="true">
      <Header variant="detail" title="Detail Produk" backHref="/" />
      <div className="aspect-4/5 w-full animate-pulse bg-muted" />
      <div className="flex flex-col gap-5 bg-card px-4 py-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <div className="h-5 w-2/3 animate-pulse bg-muted" />
            <div className="h-3.5 w-1/2 animate-pulse bg-muted" />
          </div>
          <div className="flex items-center justify-between">
            <div className="h-5 w-1/3 animate-pulse bg-muted" />
            <div className="h-5 w-20 animate-pulse bg-muted" />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <div className="h-3.5 w-full animate-pulse bg-muted" />
          <div className="h-3.5 w-5/6 animate-pulse bg-muted" />
        </div>
        <div className="flex flex-col gap-2">
          <div className="h-4 w-32 animate-pulse bg-muted" />
          <div className="h-8 w-full animate-pulse bg-muted" />
          <div className="h-8 w-full animate-pulse bg-muted" />
          <div className="h-8 w-full animate-pulse bg-muted" />
        </div>
      </div>
    </div>
  );
}

async function ProductDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await paramsPromise;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (error || !data) {
    notFound();
  }

  const product = data as Product;
  const soldCount = await getProductSoldCount(product.id);

  return (
    <>
      <ProductDetailHeader productId={product.id} productSlug={product.slug} />
      <ProductGallery
        images={product.images ?? []}
        productName={product.name}
      />
      <ProductInfo product={product} soldCount={soldCount} />
      <ProductActionBar product={product} />
    </>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto min-h-dvh max-w-md bg-card pb-24 text-foreground">
      <Suspense fallback={<ProductDetailSkeleton />}>
        <ProductDetailContent paramsPromise={params} />
      </Suspense>
    </div>
  );
}
