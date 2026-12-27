import { Suspense } from "react";
import { AdminVouchersClient } from "@/components/admin/AdminVouchersClient";
import {
  VOUCHER_SELECT_COLUMNS,
  normalizeVoucherRow,
} from "@/lib/admin-voucher";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

function AdminVouchersSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4" aria-hidden="true">
      <div className="h-14 w-full animate-pulse bg-muted" />
      <div className="h-11 w-full animate-pulse bg-muted" />
      <div className="h-44 w-full animate-pulse bg-muted" />
      <div className="h-44 w-full animate-pulse bg-muted" />
    </div>
  );
}

async function AdminVouchersContent() {
  await requireAdmin();
  const admin = createAdminClient();

  const { data } = await admin
    .from("vouchers")
    .select(VOUCHER_SELECT_COLUMNS)
    .order("created_at", { ascending: false });

  const vouchers = (data ?? []).map((row) =>
    normalizeVoucherRow(row as Record<string, unknown>)
  );

  const versionKey = vouchers
    .map(
      (v) =>
        `${v.id}:${v.code}:${v.category}:${v.discount_percent}:${v.max_discount ?? ""}:${v.min_purchase}:${v.quota}:${v.used_count}:${v.is_active}:${v.expires_at ?? ""}`
    )
    .join("|");

  return (
    <AdminVouchersClient key={versionKey} initialVouchers={vouchers} />
  );
}

export default function AdminVouchersPage() {
  return (
    <Suspense fallback={<AdminVouchersSkeleton />}>
      <AdminVouchersContent />
    </Suspense>
  );
}
