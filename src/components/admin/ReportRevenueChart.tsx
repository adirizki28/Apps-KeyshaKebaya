"use client";

import { useState } from "react";
import type { DailyRevenuePoint } from "@/lib/admin-report";
import { cn, formatRupiah } from "@/lib/utils";

export function ReportRevenueChart({
  data,
}: {
  data: DailyRevenuePoint[];
}) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const maxValue = Math.max(
    1,
    ...data.map((point) => Math.max(0, point.netSales))
  );

  const activePoint =
    data.find((point) => point.dateKey === selectedKey) ??
    [...data].reverse().find((point) => point.netSales > 0) ??
    data[data.length - 1] ??
    null;

  const isDense = data.length > 14;
  const labelInterval =
    data.length <= 8 ? 1 : data.length <= 16 ? 2 : Math.ceil(data.length / 7);

  return (
    <section className="flex flex-col gap-3 border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-h3 font-semibold text-foreground">
            Tren Omzet Bersih
          </h2>
          <p className="text-caption text-muted-foreground">
            Net Sales harian (tidak termasuk ongkir)
          </p>
        </div>

        {activePoint ? (
          <div className="flex shrink-0 flex-col items-end gap-0.5 text-right">
            <span className="text-base font-semibold text-primary tabular-nums">
              {formatRupiah(activePoint.netSales)}
            </span>
            <span className="text-label text-muted-foreground tabular-nums">
              {activePoint.label} • {activePoint.orderCount} pesanan
            </span>
          </div>
        ) : null}
      </div>

      {/* Area Grafik */}
      <div className="overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        <div
          className={cn(
            "flex h-40 items-end border-b border-border pt-4",
            isDense ? "min-w-max gap-1" : "w-full gap-1.5"
          )}
        >
          {data.map((point, index) => {
            const rawPercent =
              point.netSales > 0
                ? Math.max(8, Math.round((point.netSales / maxValue) * 100))
                : 2;
            const isSelected = activePoint?.dateKey === point.dateKey;
            const showLabel =
              index === 0 ||
              index === data.length - 1 ||
              index % labelInterval === 0 ||
              isSelected;

            return (
              <button
                key={point.dateKey}
                type="button"
                onClick={() => setSelectedKey(point.dateKey)}
                aria-label={`${point.label}: ${formatRupiah(point.netSales)}, ${point.orderCount} pesanan`}
                className={cn(
                  "group flex h-full cursor-pointer flex-col items-center justify-end gap-1.5 outline-none",
                  isDense ? "w-5 shrink-0" : "min-w-0 flex-1"
                )}
              >
                <div className="flex h-full w-full items-end justify-center">
                  <div
                    style={{ height: `${rawPercent}%` }}
                    className={cn(
                      "w-full transition-colors",
                      point.netSales > 0
                        ? isSelected
                          ? "bg-primary"
                          : "bg-accent group-hover:bg-primary/80"
                        : "bg-secondary"
                    )}
                  />
                </div>

                <span
                  className={cn(
                    "h-3 text-label leading-none tabular-nums whitespace-nowrap",
                    isSelected
                      ? "font-semibold text-primary"
                      : "text-muted-foreground",
                    !showLabel && "invisible"
                  )}
                >
                  {point.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-between gap-2 text-caption text-muted-foreground">
        <span className="tabular-nums">Rp 0</span>
        <span>Ketuk batang untuk detail harian</span>
        <span className="tabular-nums">{formatRupiah(maxValue)}</span>
      </div>
    </section>
  );
}
