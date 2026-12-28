import { Suspense } from "react";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";
import { requireAdmin } from "@/lib/auth/admin";
import { getResolvedStoreSettings } from "@/lib/store-settings-server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PaymentMethod } from "@/types/database";

function AdminSettingsSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4" aria-hidden="true">
      <div className="h-14 w-full animate-pulse bg-muted" />
      <div className="h-56 w-full animate-pulse bg-muted" />
      <div className="h-64 w-full animate-pulse bg-muted" />
      <div className="h-44 w-full animate-pulse bg-muted" />
      <div className="h-32 w-full animate-pulse bg-muted" />
    </div>
  );
}

async function AdminSettingsContent() {
  const { user, profile } = await requireAdmin();
  const admin = createAdminClient();

  const [settings, paymentMethodsRes] = await Promise.all([
    getResolvedStoreSettings(),
    admin
      .from("payment_methods")
      .select("*")
      .order("sort_order", { ascending: true }),
  ]);

  const initialPaymentMethods =
    (paymentMethodsRes.data as PaymentMethod[] | null) ?? [];

  return (
    <AdminSettingsClient
      initialSettings={settings}
      initialPaymentMethods={initialPaymentMethods}
      adminName={profile.full_name?.trim() || "Admin Keysha"}
      adminEmail={user.email ?? ""}
    />
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<AdminSettingsSkeleton />}>
      <AdminSettingsContent />
    </Suspense>
  );
}
