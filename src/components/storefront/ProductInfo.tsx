"use client";

import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { cn, formatRupiah } from "@/lib/utils";
import type { Product } from "@/types/database";

export interface ProductInfoProps {
  product: Product;
  soldCount?: number;
}

const MIN_DISPLAYED_SOLD_COUNT = 10;
const DEFAULT_DISCLAIMER =
  "Warna bisa sedikit berbeda karena pencahayaan layar HP.";

interface ParsedDescription {
  paragraphs: string[];
  specs: Array<{ label: string; value: string }>;
  bullets: string[];
  disclaimer: string | null;
}

const SKIPPED_SPEC_LABELS = new Set([
  "ukuran",
  "ukuran produk",
  "ukuran kain",
  "size",
  "dimensi",
]);

function cleanMarkdown(raw: string): string {
  return raw
    .replace(/\*{1,3}([^*\n]+?)\*{1,3}/g, "$1")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function parseDescription(rawDescription: string): ParsedDescription {
  const lines = rawDescription
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const paragraphs: string[] = [];
  const specs: Array<{ label: string; value: string }> = [];
  const bullets: string[] = [];
  let disclaimer: string | null = null;

  for (const rawLine of lines) {
    const isBullet = /^[-•*]\s+/.test(rawLine);

    if (isBullet) {
      const content = cleanMarkdown(rawLine.replace(/^[-•*]\s+/, ""));
      if (!content) continue;

      const colonIndex = content.indexOf(":");
      if (colonIndex > 0 && colonIndex < 36) {
        const label = content.slice(0, colonIndex).trim();
        const value = content.slice(colonIndex + 1).trim();
        if (label && value) {
          if (SKIPPED_SPEC_LABELS.has(label.toLowerCase())) {
            continue;
          }
          specs.push({ label, value });
          continue;
        }
      }

      bullets.push(content);
      continue;
    }

    const cleaned = cleanMarkdown(rawLine);
    if (!cleaned) continue;

    if (cleaned.toLowerCase().includes("warna bisa sedikit")) {
      disclaimer = cleaned;
    } else {
      paragraphs.push(cleaned);
    }
  }

  return { paragraphs, specs, bullets, disclaimer };
}

function sortParsedSpecs(
  specs: Array<{ label: string; value: string }>
): Array<{ label: string; value: string }> {
  const priority = new Map<string, number>([
    ["bahan", 0],
    ["karakter", 1],
  ]);

  return [...specs].sort((a, b) => {
    const pa = priority.get(a.label.toLowerCase()) ?? 99;
    const pb = priority.get(b.label.toLowerCase()) ?? 99;
    return pa - pb;
  });
}

export function ProductInfo({ product, soldCount = 0 }: ProductInfoProps) {
  const isReadyStock = product.stock > 0;
  const showSoldCount = soldCount >= MIN_DISPLAYED_SOLD_COUNT;
  const rawDescription = product.description?.trim() ?? "";

  const parsed = useMemo(
    () =>
      rawDescription
        ? parseDescription(rawDescription)
        : { paragraphs: [], specs: [], bullets: [], disclaimer: null },
    [rawDescription]
  );

  const specRows = useMemo(() => {
    const orderedParsed = sortParsedSpecs(parsed.specs);
    return [
      ...orderedParsed,
      { label: "Lebar", value: "1,5 Meter" },
      { label: "Panjang", value: "2,5 Meter" },
      { label: "Berat 1 panel", value: `${product.weight_grams} gr` },
    ];
  }, [parsed.specs, product.weight_grams]);

  const disclaimerText = parsed.disclaimer ?? DEFAULT_DISCLAIMER;

  return (
    <div className="flex w-full flex-col gap-5 bg-card px-4 py-6">
      {/* Nama, Sub-info, Harga & Badge Stok */}
      <div className="flex w-full flex-col gap-4">
        <div className="flex w-full flex-col gap-2">
          <h2 className="text-h2 font-normal text-foreground">
            {product.name}
          </h2>
          <div className="flex items-center gap-1 text-base font-normal text-placeholder">
            <span>1 Panel (1,5×2,5m)</span>
            <span
              className="size-1 shrink-0 bg-divider"
              aria-hidden="true"
            />
            <span>1 Kebaya</span>
          </div>
        </div>

        <div className="flex w-full items-center justify-between gap-2">
          <p className="text-h2 font-normal text-foreground">
            {formatRupiah(product.price)}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            {showSoldCount ? (
              <span className="text-caption font-normal text-muted-foreground tabular-nums">
                {soldCount} Terjual
              </span>
            ) : null}
            <Badge
              className={cn(
                "h-auto rounded-none border-0 px-2 py-1 text-label font-semibold",
                isReadyStock
                  ? "bg-status-info-bg text-status-info-text"
                  : "bg-status-action-bg text-status-action-text"
              )}
            >
              {isReadyStock ? "Ready Stock" : "Habis"}
            </Badge>
          </div>
        </div>
      </div>

      {/* Paragraf Pembuka & Detail Spesifikasi Kain */}
      <div className="flex w-full flex-col gap-5">
        {parsed.paragraphs.length > 0 ? (
          <div className="flex flex-col gap-2">
            {parsed.paragraphs.map((paragraph, index) => (
              <p
                key={index}
                className="text-base leading-relaxed font-normal text-muted-foreground"
              >
                {paragraph}
              </p>
            ))}
          </div>
        ) : null}

        <div className="flex w-full flex-col gap-3">
          <h3 className="text-h3 font-medium text-primary">
            Detail &amp; Spesifikasi Kain
          </h3>

          <div className="flex w-full flex-col">
            {specRows.map((row, idx) => (
              <div
                key={`${row.label}-${idx}`}
                className="flex items-start justify-between gap-4 border-b border-divider py-2 text-base font-normal"
              >
                <span className="shrink-0 text-muted-foreground">
                  {row.label}
                </span>
                <span className="text-right text-primary">{row.value}</span>
              </div>
            ))}
          </div>

          {parsed.bullets.length > 0 ? (
            <ul className="flex flex-col gap-1.5 pt-0.5 text-base leading-relaxed text-muted-foreground">
              {parsed.bullets.map((item, bIdx) => (
                <li key={bIdx} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-2 size-1.5 shrink-0 bg-accent"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : null}

          <p className="text-caption leading-relaxed text-placeholder italic">
            {disclaimerText}
          </p>
        </div>
      </div>
    </div>
  );
}
