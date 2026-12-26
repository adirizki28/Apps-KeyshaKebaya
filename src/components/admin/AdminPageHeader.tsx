"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Menu } from "lucide-react";
import { useAdminSidebar } from "@/components/admin/AdminShell";

export interface AdminPageHeaderProps {
  title: string;
  action?: ReactNode;
  children?: ReactNode;
  showBack?: boolean;
  backHref?: string;
  onBack?: () => void;
}

export function AdminPageHeader({
  title,
  action,
  children,
  showBack = false,
  backHref,
  onBack,
}: AdminPageHeaderProps) {
  const router = useRouter();
  const { openSidebar } = useAdminSidebar();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (backHref) {
      router.push(backHref);
      return;
    }
    router.back();
  };

  return (
    <header className="sticky top-0 z-30 w-full border-b border-divider bg-card print:hidden">
      <div className="flex h-14 w-full items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          {showBack ? (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Kembali"
              className="-ml-1.5 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center text-primary transition-opacity hover:opacity-70"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
            </button>
          ) : (
            <button
              type="button"
              onClick={openSidebar}
              aria-label="Buka menu admin"
              className="-ml-1.5 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center text-primary transition-opacity hover:opacity-70"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
          )}
          <h1 className="truncate font-serif text-h1 font-normal text-foreground">
            {title}
          </h1>
        </div>

        {action ? <div className="shrink-0">{action}</div> : null}
      </div>

      {children ? <div className="w-full px-4 pb-3">{children}</div> : null}
    </header>
  );
}
