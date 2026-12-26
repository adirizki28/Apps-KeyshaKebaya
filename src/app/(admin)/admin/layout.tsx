import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/auth/admin";

function AdminLayoutSkeleton() {
  return (
    <div className="mx-auto min-h-screen max-w-md bg-card">
      <div className="h-14 w-full animate-pulse border-b border-divider bg-muted" />
      <div className="flex flex-col gap-3 p-4">
        <div className="h-20 w-full animate-pulse bg-muted" />
        <div className="h-48 w-full animate-pulse bg-muted" />
      </div>
    </div>
  );
}

async function ProtectedAdminShell({ children }: { children: ReactNode }) {
  const { user, profile } = await requireAdmin();
  const adminName =
    profile.full_name ||
    (typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : null) ||
    user.email ||
    "Admin";

  return (
    <AdminShell adminName={adminName} adminAvatarUrl={profile.avatar_url ?? null}>
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminLayoutSkeleton />}>
      <ProtectedAdminShell>{children}</ProtectedAdminShell>
    </Suspense>
  );
}
