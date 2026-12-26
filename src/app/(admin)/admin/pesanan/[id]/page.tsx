import { Suspense } from "react";
import Link from "next/link";
import { AdminOrderDetailClient } from "@/components/admin/AdminOrderDetailClient";
import type { AdminOrderWithItems } from "@/components/admin/AdminPesananClient";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <div className="h-20 w-full animate-pulse bg-muted" />
      <div className="h-36 w-full animate-pulse bg-muted" />
      <div className="h-28 w-full animate-pulse bg-muted" />
    </div>
  );
}

async function AdminOrderDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await paramsPromise;
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("orders")
    .select(
      `
      *,
      order_items (
        *,
        products ( images, name )
      )
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <p className="text-h3 font-medium text-primary">
          Pesanan tidak ditemukan
        </p>
        <Link
          href="/admin/pesanan"
          className="flex h-10 items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground"
        >
          Kembali ke Pesanan
        </Link>
      </div>
    );
  }

  const order: AdminOrderWithItems = {
    ...(data as AdminOrderWithItems),
    order_items: (data as AdminOrderWithItems).order_items ?? [],
  };

  return <AdminOrderDetailClient initialOrder={order} />;
}

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <AdminOrderDetailContent paramsPromise={params} />
    </Suspense>
  );
}
