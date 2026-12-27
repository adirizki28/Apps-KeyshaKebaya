import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AdminVoucherFormClient } from "@/components/admin/AdminVoucherFormClient";
import {
  VOUCHER_SELECT_COLUMNS,
  normalizeVoucherRow,
} from "@/lib/admin-voucher";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

function AdminVoucherFormSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4" aria-hidden="true">
      <div className="h-14 w-full animate-pulse bg-muted" />
      <div className="h-11 w-full animate-pulse bg-muted" />
      <div className="h-11 w-full animate-pulse bg-muted" />
      <div className="h-11 w-full animate-pulse bg-muted" />
    </div>
  );
}

async function EditVoucherContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const admin = createAdminClient();

  const { data } = await admin
    .from("vouchers")
    .select(VOUCHER_SELECT_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (!data) {
    notFound();
  }

  const voucher = normalizeVoucherRow(data as Record<string, unknown>);
  return <AdminVoucherFormClient mode="edit" initialVoucher={voucher} />;
}

export default function AdminEditVoucherPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<AdminVoucherFormSkeleton />}>
      <EditVoucherContent params={params} />
    </Suspense>
  );
}
