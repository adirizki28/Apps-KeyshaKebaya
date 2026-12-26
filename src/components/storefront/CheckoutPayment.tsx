"use client";

import { Building2, QrCode } from "lucide-react";
import { cn } from "@/lib/utils";

export type PaymentMethodCode = "QRIS" | "SEABANK";

export interface CheckoutPaymentProps {
  selectedMethod: PaymentMethodCode | null;
  onSelect: (method: PaymentMethodCode) => void;
}

const PAYMENT_OPTIONS: Array<{
  code: PaymentMethodCode;
  label: string;
  subtitle: string;
  icon: typeof QrCode;
}> = [
  {
    code: "QRIS",
    label: "QRIS",
    subtitle: "Scan dari semua e-wallet & mobile banking",
    icon: QrCode,
  },
  {
    code: "SEABANK",
    label: "SeaBank",
    subtitle: "Transfer Virtual Account SeaBank",
    icon: Building2,
  },
];

export function CheckoutPayment({
  selectedMethod,
  onSelect,
}: CheckoutPaymentProps) {
  return (
    <section className="flex w-full flex-col gap-2">
      <h2 className="text-h3 font-medium text-primary">Metode Pembayaran</h2>

      <div className="flex flex-col gap-2">
        {PAYMENT_OPTIONS.map(({ code, label, subtitle, icon: Icon }) => {
          const isSelected = selectedMethod === code;

          return (
            <button
              key={code}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(code)}
              className={cn(
                "flex w-full cursor-pointer items-center justify-between border p-4 text-left transition-colors",
                isSelected
                  ? "border-primary bg-card"
                  : "border-divider bg-card hover:border-accent"
              )}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-secondary text-primary">
                  <Icon className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <div className="flex flex-col">
                  <span className="text-h3 font-medium text-primary">
                    {label}
                  </span>
                  <span className="text-caption text-muted-foreground">
                    {subtitle}
                  </span>
                </div>
              </div>

              <span
                aria-hidden="true"
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center border",
                  isSelected ? "border-primary" : "border-border"
                )}
              >
                {isSelected ? <span className="size-2.5 bg-primary" /> : null}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
