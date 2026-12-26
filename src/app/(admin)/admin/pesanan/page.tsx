import { Suspense } from "react";
import {
  AdminPesananClient,
  type AdminOrderWithItems,
} from "@/components/admin/AdminPesananClient";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

function AdminPesananSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <div className="h-11 w-full animate-pulse bg-muted" />
      <div className="flex gap-2">
        <div className="h-7 w-16 animate-pulse bg-muted" />
        <div className="h-7 w-24 animate-pulse bg-muted" />
        <div className="h-7 w-28 animate-pulse bg-muted" />
      </div>
      <div className="h-36 w-full animate-pulse bg-muted" />
      <div className="h-36 w-full animate-pulse bg-muted" />
    </div>
  );
}

async function AdminPesananContent() {
  await requireAdmin();
  const admin = createAdminClient();

  const { data } = await admin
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
    .order("created_at", { ascending: false });

  const orders: AdminOrderWithItems[] = (
    (data as AdminOrderWithItems[]) ?? []
  ).map((order) => ({
    ...order,
    order_items: order.order_items ?? [],
  }));

  return <AdminPesananClient orders={orders} />;
}

export default function AdminPesananPage() {
  return (
    <Suspense fallback={<AdminPesananSkeleton />}>
      <AdminPesananContent />
    </Suspense>
  );
}
