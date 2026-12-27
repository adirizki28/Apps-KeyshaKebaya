import { Suspense } from "react";
import { AdminVoucherFormClient } from "@/components/admin/AdminVoucherFormClient";
import { requireAdmin } from "@/lib/auth/admin";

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

async function NewVoucherContent() {
  await requireAdmin();
  return <AdminVoucherFormClient mode="create" />;
}

export default function AdminNewVoucherPage() {
  return (
    <Suspense fallback={<AdminVoucherFormSkeleton />}>
      <NewVoucherContent />
    </Suspense>
  );
}
