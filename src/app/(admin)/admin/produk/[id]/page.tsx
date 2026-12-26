import { Suspense } from "react";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminProductFormClient } from "@/components/admin/AdminProductFormClient";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Product } from "@/types/database";

async function EditProdukContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await paramsPromise;
  const admin = createAdminClient();

  const [productRes, categoriesRes] = await Promise.all([
    admin.from("products").select("*").eq("id", id).maybeSingle(),
    admin
      .from("categories")
      .select("name")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
  ]);

  if (productRes.error || !productRes.data) {
    return (
      <div className="flex flex-col">
        <AdminPageHeader
          title="Edit Produk"
          showBack
          backHref="/admin/produk"
        />
        <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
          <p className="text-h3 font-medium text-primary">
            Produk tidak ditemukan
          </p>
          <Link
            href="/admin/produk"
            className="mt-2 flex h-10 items-center justify-center bg-primary px-5 text-base text-primary-foreground"
          >
            Kembali ke Produk
          </Link>
        </div>
      </div>
    );
  }

  const categoryNames = (
    (categoriesRes.data as Array<{ name: string }>) ?? []
  ).map((c) => c.name);

  return (
    <AdminProductFormClient
      categories={categoryNames}
      initialProduct={productRes.data as Product}
    />
  );
}

export default function AdminEditProdukPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-4 p-4">
          <div className="h-14 w-full animate-pulse bg-muted" />
          <div className="mx-auto h-56 w-48 animate-pulse bg-muted" />
        </div>
      }
    >
      <EditProdukContent paramsPromise={params} />
    </Suspense>
  );
}
