import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/auth/admin";

function AdminLayoutSkeleton() {
  return (
    <div className="min-h-dvh w-full bg-card">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-card">
        {/* Header Skeleton */}
        <header className="flex h-14 w-full shrink-0 items-center justify-between border-b border-divider bg-card px-4">
          <div className="flex items-center gap-3">
            <div className="size-8 animate-pulse bg-secondary" />
            <div className="h-5 w-28 animate-pulse bg-secondary" />
          </div>
          <div className="h-8 w-20 animate-pulse bg-secondary" />
        </header>

        {/* Content Skeleton */}
        <div className="flex flex-1 flex-col gap-4 p-4">
          {/* Metric Grid 2x2 */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2 border border-divider bg-card p-3.5">
              <div className="h-3 w-20 animate-pulse bg-secondary" />
              <div className="h-6 w-28 animate-pulse bg-secondary" />
            </div>
            <div className="flex flex-col gap-2 border border-divider bg-card p-3.5">
              <div className="h-3 w-20 animate-pulse bg-secondary" />
              <div className="h-6 w-16 animate-pulse bg-secondary" />
            </div>
            <div className="flex flex-col gap-2 border border-divider bg-card p-3.5">
              <div className="h-3 w-24 animate-pulse bg-secondary" />
              <div className="h-6 w-20 animate-pulse bg-secondary" />
            </div>
            <div className="flex flex-col gap-2 border border-divider bg-card p-3.5">
              <div className="h-3 w-20 animate-pulse bg-secondary" />
              <div className="h-6 w-24 animate-pulse bg-secondary" />
            </div>
          </div>

          {/* Highlight / Chart Card Skeleton */}
          <div className="flex flex-col gap-3 border border-divider bg-card p-4">
            <div className="h-4 w-36 animate-pulse bg-secondary" />
            <div className="h-32 w-full animate-pulse bg-secondary" />
          </div>

          {/* List Rows Skeleton */}
          <div className="flex flex-col gap-2.5">
            <div className="h-4 w-32 animate-pulse bg-secondary" />
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center gap-3 border border-divider bg-card p-3.5"
              >
                <div className="size-11 shrink-0 animate-pulse bg-secondary" />
                <div className="flex flex-1 flex-col gap-2">
                  <div className="h-4 w-3/5 animate-pulse bg-secondary" />
                  <div className="h-3 w-2/5 animate-pulse bg-secondary" />
                </div>
              </div>
            ))}
          </div>
        </div>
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
