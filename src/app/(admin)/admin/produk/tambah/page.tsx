import { Suspense } from "react";
import { AdminProductFormClient } from "@/components/admin/AdminProductFormClient";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

async function TambahProdukContent() {
  await requireAdmin();
  const admin = createAdminClient();

  const { data } = await admin
    .from("categories")
    .select("name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  const categoryNames = ((data as Array<{ name: string }>) ?? []).map(
    (c) => c.name
  );

  return <AdminProductFormClient categories={categoryNames} />;
}

export default function AdminTambahProdukPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-4 p-4">
          <div className="h-14 w-full animate-pulse bg-muted" />
          <div className="mx-auto h-56 w-48 animate-pulse bg-muted" />
        </div>
      }
    >
      <TambahProdukContent />
    </Suspense>
  );
}
