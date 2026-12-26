"use client";

import { useState } from "react";
import { Building2, ChevronDown, ChevronUp, QrCode } from "lucide-react";
import { cn } from "@/lib/utils";

export type PaymentMethodCode =
  | "qris"
  | "bca_va"
  | "mandiri_va"
  | "bni_va"
  | "bri_va"
  | "permata_va";

export interface CheckoutPaymentProps {
  selectedMethod: PaymentMethodCode | null;
  onSelect: (method: PaymentMethodCode) => void;
}

const VA_OPTIONS: Array<{
  code: PaymentMethodCode;
  badge: string;
  label: string;
  subtitle: string;
}> = [
  {
    code: "bca_va",
    badge: "BCA",
    label: "BCA Virtual Account",
    subtitle: "Otomatis terverifikasi via m-BCA / KlikBCA / ATM",
  },
  {
    code: "mandiri_va",
    badge: "MDR",
    label: "Mandiri Bill Payment / VA",
    subtitle: "Bayar via Livin' by Mandiri / ATM Mandiri",
  },
  {
    code: "bni_va",
    badge: "BNI",
    label: "BNI Virtual Account",
    subtitle: "Otomatis terverifikasi via BNI Mobile / ATM",
  },
  {
    code: "bri_va",
    badge: "BRI",
    label: "BRI Virtual Account",
    subtitle: "Otomatis terverifikasi via BRImo / ATM BRI",
  },
  {
    code: "permata_va",
    badge: "PMT",
    label: "Permata Virtual Account",
    subtitle: "Otomatis terverifikasi via PermataMobile / ATM",
  },
];

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  qris: "QRIS",
  QRIS: "QRIS",
  bca_va: "BCA Virtual Account",
  mandiri_va: "Mandiri Bill Payment / VA",
  bni_va: "BNI Virtual Account",
  bri_va: "BRI Virtual Account",
  permata_va: "Permata Virtual Account",
  SEABANK: "Virtual Account",
};

function RadioIndicator({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-5 shrink-0 items-center justify-center border",
        selected ? "border-primary" : "border-border"
      )}
    >
      {selected ? <span className="size-2.5 bg-primary" /> : null}
    </span>
  );
}

export function CheckoutPayment({
  selectedMethod,
  onSelect,
}: CheckoutPaymentProps) {
  const isVaSelected = VA_OPTIONS.some((opt) => opt.code === selectedMethod);
  const [vaOpen, setVaOpen] = useState(false);

  return (
    <section className="flex w-full flex-col gap-2">
      <h2 className="text-h3 font-medium text-primary">Metode Pembayaran</h2>

      <div className="flex flex-col gap-2">
        {/* QRIS */}
        <button
          type="button"
          role="radio"
          aria-checked={selectedMethod === "qris"}
          onClick={() => onSelect("qris")}
          className={cn(
            "flex w-full cursor-pointer items-center justify-between border p-4 text-left transition-colors",
            selectedMethod === "qris"
              ? "border-primary bg-card"
              : "border-divider bg-card hover:border-accent"
          )}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-6 w-10 shrink-0 items-center justify-center border border-border bg-background text-primary">
              <QrCode className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <div className="flex flex-col">
              <span className="text-h3 font-medium text-primary">QRIS</span>
              <span className="text-caption text-muted-foreground">
                Scan dari semua e-wallet &amp; mobile banking
              </span>
            </div>
          </div>

          <RadioIndicator selected={selectedMethod === "qris"} />
        </button>

        {/* Virtual Account Accordion */}
        <div
          className={cn(
            "flex flex-col border bg-card transition-colors",
            isVaSelected ? "border-primary" : "border-divider"
          )}
        >
          <button
            type="button"
            onClick={() => setVaOpen((prev) => !prev)}
            aria-expanded={vaOpen}
            className="flex w-full cursor-pointer items-center justify-between p-4 text-left"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-6 w-10 shrink-0 items-center justify-center border border-border bg-background text-primary">
                <Building2 className="h-4 w-4" strokeWidth={1.5} />
              </div>
              <div className="flex flex-col">
                <span className="text-h3 font-medium text-primary">
                  Virtual Account
                </span>
                <span className="text-caption text-muted-foreground">
                  BCA, Mandiri, BNI, BRI, Permata
                </span>
              </div>
            </div>

            {vaOpen ? (
              <ChevronUp
                className="h-4 w-4 shrink-0 text-muted-foreground"
                strokeWidth={1.75}
              />
            ) : (
              <ChevronDown
                className="h-4 w-4 shrink-0 text-muted-foreground"
                strokeWidth={1.75}
              />
            )}
          </button>

          {vaOpen ? (
            <div className="flex flex-col divide-y divide-divider border-t border-divider">
              {VA_OPTIONS.map((option) => {
                const isSelected = selectedMethod === option.code;

                return (
                  <button
                    key={option.code}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => onSelect(option.code)}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left transition-colors",
                      isSelected ? "bg-background" : "bg-card hover:bg-background"
                    )}
                  >
                    <div className="flex items-center gap-3 pr-2">
                      <span className="flex h-6 w-10 shrink-0 items-center justify-center border border-border bg-card text-label font-semibold tracking-wider text-primary">
                        {option.badge}
                      </span>
                      <div className="flex flex-col">
                        <span className="text-base font-medium text-primary">
                          {option.label}
                        </span>
                        <span className="text-caption text-muted-foreground">
                          {option.subtitle}
                        </span>
                      </div>
                    </div>

                    <RadioIndicator selected={isSelected} />
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
