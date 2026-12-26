export { cn } from "cn";

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function generateSku(
  category: string,
  color: string,
  motifCode: string
): string {
  const clean = (value: string, maxLength: number) =>
    value
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, maxLength);

  const catPart = clean(category, 3) || "GEN";
  const colorPart = clean(color, 3) || "CLR";
  const motifPart = clean(motifCode, 6) || "000";

  return `KK-${catPart}-${colorPart}-${motifPart}`;
}
