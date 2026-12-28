"use client";

import { useState } from "react";
import { Building2, ChevronDown, ChevronUp, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PaymentMethod } from "@/types/database";

export type PaymentMethodCode = string;

export interface CheckoutPaymentProps {
  methods: PaymentMethod[];
  loading?: boolean;
  selectedMethod: PaymentMethodCode | null;
  onSelect: (method: PaymentMethodCode) => void;
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  qris: "QRIS",
  QRIS: "QRIS",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
  bca_va: "BCA Virtual Account",
  mandiri_va: "Mandiri Bill Payment / VA",
  bni_va: "BNI Virtual Account",
  bri_va: "BRI Virtual Account",
  permata_va: "Permata Virtual Account",
  SEABANK: "Virtual Account",
};

const DEFAULT_BADGES: Record<string, string> = {
  bca_va: "BCA",
  mandiri_va: "MDR",
  bni_va: "BNI",
  bri_va: "BRI",
  permata_va: "PMT",
  gopay: "GPY",
  shopeepay: "SPY",
};

const DEFAULT_SUBTITLES: Record<string, string> = {
  qris: "Scan dari semua e-wallet & mobile banking",
  gopay: "Bayar instan via aplikasi GoPay / Gojek",
  shopeepay: "Bayar instan via aplikasi ShopeePay / Shopee",
  bca_va: "Otomatis terverifikasi via m-BCA / KlikBCA / ATM",
  mandiri_va: "Bayar via Livin' by Mandiri / ATM Mandiri",
  bni_va: "Otomatis terverifikasi via BNI Mobile / ATM",
  bri_va: "Otomatis terverifikasi via BRImo / ATM BRI",
  permata_va: "Otomatis terverifikasi via PermataMobile / ATM",
};

function isVirtualAccountMethod(method: PaymentMethod): boolean {
  const code = method.code.toLowerCase();
  const category = (method.category ?? "").toLowerCase();
  return (
    code.endsWith("_va") ||
    category === "bank_transfer" ||
    category === "virtual_account" ||
    category === "va"
  );
}

function getMethodLabel(method: PaymentMethod): string {
  const label = method.label?.trim() || method.name?.trim();
  if (label) return label;
  const code = method.code.toLowerCase();
  return PAYMENT_METHOD_LABELS[code] ?? method.code.toUpperCase();
}

function getMethodBadge(method: PaymentMethod): string {
  const code = method.code.toLowerCase();
  if (DEFAULT_BADGES[code]) return DEFAULT_BADGES[code];
  return getMethodLabel(method).slice(0, 3).toUpperCase();
}

function getMethodSubtitle(method: PaymentMethod): string {
  const desc = method.subtitle?.trim() || method.description?.trim();
  if (desc) return desc;
  return DEFAULT_SUBTITLES[method.code.toLowerCase()] ?? "Terverifikasi otomatis";
}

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

function MethodIcon({ method }: { method: PaymentMethod }) {
  const code = method.code.toLowerCase();
  if (code === "qris") {
    return (
      <img
        src="/qris.png"
        alt="QRIS"
        className="h-full w-full object-contain p-0.5"
      />
    );
  }
  if (code === "gopay" || code === "shopeepay") {
    return <Wallet className="h-4 w-4" strokeWidth={1.5} />;
  }
  return (
    <span className="text-label font-semibold tracking-wider text-primary">
      {getMethodBadge(method)}
    </span>
  );
}

export function CheckoutPayment({
  methods,
  loading = false,
  selectedMethod,
  onSelect,
}: CheckoutPaymentProps) {
  const directMethods = methods.filter((m) => !isVirtualAccountMethod(m));
  const vaMethods = methods.filter((m) => isVirtualAccountMethod(m));

  const isVaSelected = vaMethods.some(
    (opt) => opt.code.toLowerCase() === (selectedMethod ?? "").toLowerCase()
  );
  const [vaOpen, setVaOpen] = useState(false);

  const vaSummaryText = vaMethods
    .map((m) => getMethodBadge(m))
    .join(", ");

  return (
    <section className="flex w-full flex-col gap-2">
      <h2 className="text-h3 font-medium text-primary">Metode Pembayaran</h2>

      {loading ? (
        <div className="flex flex-col gap-2">
          <div className="h-[74px] w-full animate-pulse border border-divider bg-muted" />
          <div className="h-[74px] w-full animate-pulse border border-divider bg-muted" />
        </div>
      ) : methods.length === 0 ? (
        <div className="border border-divider bg-card p-4 text-base text-muted-foreground">
          Belum ada metode pembayaran yang aktif saat ini.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {/* Metode Non-VA (QRIS, GoPay, ShopeePay, dll.) */}
          {directMethods.map((method) => {
            const normalizedCode = method.code.toLowerCase();
            const isSelected =
              (selectedMethod ?? "").toLowerCase() === normalizedCode;

            return (
              <button
                key={method.id || method.code}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelect(normalizedCode)}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between border p-4 text-left transition-colors",
                  isSelected
                    ? "border-primary bg-card"
                    : "border-divider bg-card hover:border-accent"
                )}
              >
                <div className="flex items-center gap-3 pr-2">
                  <div
                    className={cn(
                      "flex h-6 w-10 shrink-0 items-center justify-center overflow-hidden border border-border text-primary",
                      normalizedCode === "qris" ? "bg-card" : "bg-background"
                    )}
                  >
                    <MethodIcon method={method} />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-h3 font-semibold text-primary">
                      {getMethodLabel(method)}
                    </span>
                    <span className="text-base text-muted-foreground">
                      {getMethodSubtitle(method)}
                    </span>
                  </div>
                </div>

                <RadioIndicator selected={isSelected} />
              </button>
            );
          })}

          {/* Virtual Account Accordion */}
          {vaMethods.length > 0 ? (
            <div
              className={cn(
                "flex flex-col border bg-card transition-colors",
                isVaSelected ? "border-primary" : "border-divider"
              )}
            >
              <button
                type="button"
                onClick={() => setVaOpen((prev) => !prev)}
                aria-expanded={vaOpen || isVaSelected}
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
                      {vaSummaryText}
                    </span>
                  </div>
                </div>

                {vaOpen || isVaSelected ? (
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

              {vaOpen || isVaSelected ? (
                <div className="flex flex-col divide-y divide-divider border-t border-divider">
                  {vaMethods.map((option) => {
                    const normalizedCode = option.code.toLowerCase();
                    const isSelected =
                      (selectedMethod ?? "").toLowerCase() === normalizedCode;

                    return (
                      <button
                        key={option.id || option.code}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => onSelect(normalizedCode)}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left transition-colors",
                          isSelected
                            ? "bg-background"
                            : "bg-card hover:bg-background"
                        )}
                      >
                        <div className="flex items-center gap-3 pr-2">
                          <span className="flex h-6 w-10 shrink-0 items-center justify-center border border-border bg-card text-label font-semibold tracking-wider text-primary">
                            {getMethodBadge(option)}
                          </span>
                          <div className="flex flex-col gap-0.5">
                            <span className="text-h3 font-medium text-primary">
                              {getMethodLabel(option)}
                            </span>
                            <span className="text-base text-muted-foreground">
                              {getMethodSubtitle(option)}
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
          ) : null}
        </div>
      )}
    </section>
  );
}
