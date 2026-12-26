import { Suspense } from "react";
import { AdminProdukClient } from "@/components/admin/AdminProdukClient";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Product } from "@/types/database";

function AdminProdukSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4" aria-hidden="true">
      <div className="h-14 w-full animate-pulse bg-muted" />
      <div className="h-24 w-full animate-pulse bg-muted" />
      <div className="h-24 w-full animate-pulse bg-muted" />
    </div>
  );
}

async function AdminProdukContent() {
  await requireAdmin();
  const admin = createAdminClient();

  const { data } = await admin
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  return <AdminProdukClient products={(data as Product[]) ?? []} />;
}

export default function AdminProdukPage() {
  return (
    <Suspense fallback={<AdminProdukSkeleton />}>
      <AdminProdukContent />
    </Suspense>
  );
}
