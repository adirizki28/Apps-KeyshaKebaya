"use client";

import { ChevronRight, Menu } from "lucide-react";

export interface AdminHeaderProps {
  title: string;
  onMenuClick: () => void;
  periodLabel?: string;
  onPeriodClick?: () => void;
}

export function AdminHeader({
  title,
  onMenuClick,
  periodLabel = "Hari Ini",
  onPeriodClick,
}: AdminHeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-14 w-full border-b border-divider bg-card print:hidden">
      <div className="mx-auto flex h-full max-w-md items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Buka menu admin"
            className="-ml-1.5 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center text-primary transition-opacity hover:opacity-70"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </button>
          <h1 className="truncate font-serif text-h1 font-normal text-foreground">
            {title}
          </h1>
        </div>

        <button
          type="button"
          onClick={onPeriodClick}
          className="flex shrink-0 cursor-pointer items-center gap-1 border border-border bg-card px-3 py-1.5 text-base font-normal text-primary transition-colors hover:bg-background"
        >
          <span>{periodLabel}</span>
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>
    </header>
  );
}
