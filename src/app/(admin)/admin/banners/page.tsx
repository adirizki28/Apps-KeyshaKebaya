import { Suspense } from "react";
import { AdminBannersClient } from "@/components/admin/AdminBannersClient";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Banner } from "@/types/database";

function AdminBannersSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4" aria-hidden="true">
      <div className="h-14 w-full animate-pulse bg-muted" />
      <div className="h-11 w-full animate-pulse bg-muted" />
      <div className="h-52 w-full animate-pulse bg-muted" />
      <div className="h-52 w-full animate-pulse bg-muted" />
    </div>
  );
}

async function AdminBannersContent() {
  await requireAdmin();
  const admin = createAdminClient();

  const { data } = await admin
    .from("banners")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  return <AdminBannersClient initialBanners={(data as Banner[]) ?? []} />;
}

export default function AdminBannersPage() {
  return (
    <Suspense fallback={<AdminBannersSkeleton />}>
      <AdminBannersContent />
    </Suspense>
  );
}
