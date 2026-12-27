"use client";

import { useEffect, useState } from "react";
import { Truck } from "lucide-react";
import type { ShippingRateOption } from "@/app/api/shipping/rates/route";
import type { CartItemData } from "@/components/storefront/CartProvider";
import { cn, formatRupiah } from "@/lib/utils";

export interface CheckoutShippingProps {
  postalCode: string | null;
  items: CartItemData[];
  selectedRate: ShippingRateOption | null;
  onSelect: (rate: ShippingRateOption) => void;
  onRatesUpdated?: (rates: ShippingRateOption[]) => void;
}

export function CheckoutShipping({
  postalCode,
  items,
  selectedRate,
  onSelect,
  onRatesUpdated,
}: CheckoutShippingProps) {
  const [rates, setRates] = useState<ShippingRateOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const itemsKey = items
    .map((i) => `${i.id}:${i.quantity}:${i.weight_grams || 350}`)
    .join("|");

  useEffect(() => {
    const cleanPostal = (postalCode ?? "").replace(/\D/g, "");
    if (!cleanPostal || cleanPostal.length < 5 || items.length === 0) {
      setRates([]);
      setError(null);
      return;
    }

    let active = true;

    async function fetchRates() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/shipping/rates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            destination_postal_code: cleanPostal,
            items: items.map((item) => ({
              name: item.name,
              description: "1 Panel (1,5x2,5m)",
              value: item.price,
              weight: item.weight_grams > 0 ? item.weight_grams : 350,
              quantity: item.quantity,
            })),
          }),
        });

        const data = (await res.json()) as {
          pricing?: ShippingRateOption[];
          error?: string;
        };

        if (!active) return;

        if (!res.ok || !data.pricing) {
          setError(
            data.error ??
              "Tarif ongkir belum tersedia. Pastikan kode pos tujuan sudah benar dan sesuai wilayah."
          );
          setRates([]);
          return;
        }

        setRates(data.pricing);
        onRatesUpdated?.(data.pricing);
      } catch {
        if (!active) return;
        setError("Tidak dapat terhubung ke layanan ongkos kirim.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchRates();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postalCode, itemsKey]);

  return (
    <section className="flex w-full flex-col gap-2">
      <h2 className="text-h3 font-medium text-primary">Pilihan Pengiriman</h2>

      {!postalCode ? (
        <div className="border border-border bg-background p-4 text-base text-muted-foreground">
          Pilih alamat pengiriman terlebih dahulu untuk melihat tarif kurir.
        </div>
      ) : loading ? (
        <div className="flex flex-col gap-2">
          <div className="h-[72px] w-full animate-pulse border border-border bg-muted" />
          <div className="h-[72px] w-full animate-pulse border border-border bg-muted" />
        </div>
      ) : error ? (
        <div className="border border-destructive bg-status-action-bg p-4 text-base text-status-action-text">
          {error}
        </div>
      ) : rates.length === 0 ? (
        <div className="border border-border bg-background p-4 text-base text-muted-foreground">
          Tidak ada layanan kurir yang tersedia untuk kode pos ini.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {rates.map((rate) => {
            const isSelected =
              selectedRate?.courier_code === rate.courier_code &&
              selectedRate?.service_code === rate.service_code;

            return (
              <button
                key={`${rate.courier_code}-${rate.service_code}`}
                type="button"
                onClick={() => onSelect(rate)}
                className={cn(
                  "relative flex w-full cursor-pointer items-center justify-between overflow-hidden border p-4 text-left transition-colors",
                  isSelected
                    ? "border-primary bg-card"
                    : "border-border bg-card hover:border-accent"
                )}
              >
                {isSelected ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 right-0 h-0 w-0 border-t-[20px] border-l-[20px] border-t-primary border-l-transparent"
                  />
                ) : null}

                <div className="flex flex-col gap-1 pr-3">
                  <div className="flex items-center gap-2">
                    <Truck
                      className="h-4 w-4 shrink-0 text-primary"
                      strokeWidth={1.75}
                    />
                    <span className="text-h3 font-semibold tracking-tight text-primary">
                      {rate.courier_name}
                    </span>
                    <span className="text-caption font-medium text-muted-foreground">
                      {rate.service_name}
                    </span>
                  </div>
                  <p className="text-caption text-placeholder">
                    {rate.estimated_arrival_text}
                  </p>
                </div>

                <span className="shrink-0 whitespace-nowrap text-h3 font-normal text-primary">
                  {formatRupiah(rate.price)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
