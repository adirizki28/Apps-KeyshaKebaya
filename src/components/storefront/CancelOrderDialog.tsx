"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const CANCEL_ORDER_REASONS = [
  "Ingin mengubah alamat pengiriman atau produk",
  "Ingin mengganti metode pembayaran",
  "Menemukan promo atau kode voucher lain",
  "Berubah pikiran / tidak jadi memesan",
  "Lainnya",
] as const;

export interface CancelOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  onCancelled: (reason: string) => void;
}

export function CancelOrderDialog({
  open,
  onOpenChange,
  orderId,
  onCancelled,
}: CancelOrderDialogProps) {
  const [selectedReason, setSelectedReason] = useState<string>("");
  const [otherReason, setOtherReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);

  const isOtherSelected = selectedReason === "Lainnya";
  const isValid =
    selectedReason.length > 0 &&
    (!isOtherSelected || otherReason.trim().length > 0);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !isCancelling) {
      setSelectedReason("");
      setOtherReason("");
    }
    if (!isCancelling) {
      onOpenChange(nextOpen);
    }
  };

  const handleConfirm = async () => {
    if (!isValid || isCancelling) return;

    const finalReason = isOtherSelected
      ? otherReason.trim()
      : selectedReason;

    setIsCancelling(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cancel",
          cancel_reason: finalReason,
        }),
      });
      const data = (await res.json()) as { status?: string; error?: string };

      if (!res.ok) {
        toast.error(data.error ?? "Gagal membatalkan pesanan.");
        return;
      }

      toast.success("Pesanan berhasil dibatalkan");
      setSelectedReason("");
      setOtherReason("");
      onOpenChange(false);
      onCancelled(finalReason);
    } catch {
      toast.error("Tidak dapat terhubung ke server.");
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-sm rounded-none border-border bg-card p-5 text-foreground">
        <DialogHeader>
          <DialogTitle className="font-serif text-h1 font-normal text-foreground">
            Batalkan Pesanan?
          </DialogTitle>
          <p className="text-base text-muted-foreground">
            Pilih alasan pembatalan pesanan Anda.
          </p>
        </DialogHeader>

        <div
          role="radiogroup"
          aria-label="Alasan pembatalan pesanan"
          className="flex flex-col gap-2 pt-1"
        >
          {CANCEL_ORDER_REASONS.map((reason) => {
            const checked = selectedReason === reason;
            return (
              <label
                key={reason}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5 border px-3 py-2.5 text-base transition-colors",
                  checked
                    ? "border-primary bg-background text-primary"
                    : "border-border bg-card text-foreground hover:border-accent"
                )}
              >
                <input
                  type="radio"
                  name="cancel_order_reason"
                  value={reason}
                  checked={checked}
                  disabled={isCancelling}
                  onChange={() => setSelectedReason(reason)}
                  className="shrink-0 accent-primary"
                />
                <span>{reason}</span>
              </label>
            );
          })}
        </div>

        {isOtherSelected ? (
          <input
            type="text"
            value={otherReason}
            onChange={(e) => setOtherReason(e.target.value)}
            disabled={isCancelling}
            placeholder="Tuliskan alasan pembatalan Anda..."
            aria-label="Alasan pembatalan lainnya"
            className="h-11 w-full rounded-none border border-border bg-card px-3.5 text-base text-foreground outline-none placeholder:text-placeholder focus:border-primary"
          />
        ) : null}

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            disabled={isCancelling}
            onClick={() => handleOpenChange(false)}
            className="flex h-10 cursor-pointer items-center justify-center border border-border bg-card text-base font-normal text-primary transition-colors hover:bg-secondary disabled:opacity-60"
          >
            Kembali
          </button>
          <button
            type="button"
            disabled={!isValid || isCancelling}
            onClick={() => void handleConfirm()}
            className="flex h-10 cursor-pointer items-center justify-center gap-2 bg-destructive text-base font-normal text-destructive-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isCancelling ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Ya, Batalkan"
            )}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
