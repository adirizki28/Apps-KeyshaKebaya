"use client";

import { cn } from "@/lib/utils";

export interface BannerToggleSwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel: string;
}

export function BannerToggleSwitch({
  checked,
  onCheckedChange,
  disabled = false,
  ariaLabel,
}: BannerToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center border transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
        checked
          ? "border-primary bg-primary"
          : "border-border bg-secondary"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none inline-block size-4 transition-transform duration-150",
          checked
            ? "translate-x-[22px] bg-primary-foreground"
            : "translate-x-[3px] bg-placeholder"
        )}
      />
    </button>
  );
}
