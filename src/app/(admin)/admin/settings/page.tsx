import { Suspense } from "react";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";
import { requireAdmin } from "@/lib/auth/admin";
import { getResolvedStoreSettings } from "@/lib/store-settings-server";

function AdminSettingsSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4" aria-hidden="true">
      <div className="h-14 w-full animate-pulse bg-muted" />
      <div className="h-56 w-full animate-pulse bg-muted" />
      <div className="h-64 w-full animate-pulse bg-muted" />
      <div className="h-32 w-full animate-pulse bg-muted" />
    </div>
  );
}

async function AdminSettingsContent() {
  const { user, profile } = await requireAdmin();
  const settings = await getResolvedStoreSettings();

  return (
    <AdminSettingsClient
      initialSettings={settings}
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
