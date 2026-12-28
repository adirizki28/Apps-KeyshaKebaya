"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  calculateVoucherDiscount,
  getVoucherQuota,
} from "@/lib/admin-voucher";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/utils";
import type { Voucher } from "@/types/database";

export interface CheckoutVoucherProps {
  subtotal: number;
  appliedVoucher: Voucher | null;
  discountAmount: number;
  onApply: (voucher: Voucher, discountAmount: number) => void;
  onClear: () => void;
}

export function CheckoutVoucher({
  subtotal,
  appliedVoucher,
  discountAmount,
  onApply,
  onClear,
}: CheckoutVoucherProps) {
  const [code, setCode] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const handleApply = async () => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      setFeedback({ type: "error", message: "Masukkan kode voucher." });
      return;
    }

    setIsChecking(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("vouchers")
        .select("*")
        .ilike("code", normalized)
        .eq("is_active", true)
        .maybeSingle();

      if (error || !data) {
        setFeedback({
          type: "error",
          message: "Kode voucher tidak ditemukan atau tidak aktif.",
        });
        return;
      }

      const rawVoucher = data as Record<string, unknown>;
      const voucher = data as Voucher;
      const now = Date.now();

      if (voucher.starts_at && new Date(voucher.starts_at).getTime() > now) {
        setFeedback({
          type: "error",
          message: "Voucher belum dapat digunakan saat ini.",
        });
        return;
      }

      if (voucher.expires_at && new Date(voucher.expires_at).getTime() < now) {
        setFeedback({
          type: "error",
          message: "Masa berlaku voucher sudah berakhir.",
        });
        return;
      }

      const quota = getVoucherQuota(rawVoucher);
      const usedCount = Number(rawVoucher.used_count ?? 0);
      if (quota !== null && Number.isFinite(usedCount) && usedCount >= quota) {
        setFeedback({
          type: "error",
          message: "Kuota penggunaan voucher sudah habis.",
        });
        return;
      }

      const minPurchase = Number(rawVoucher.min_purchase ?? 0);
      if (
        Number.isFinite(minPurchase) &&
        minPurchase > 0 &&
        subtotal < minPurchase
      ) {
        setFeedback({
          type: "error",
          message: `Minimal belanja ${formatRupiah(minPurchase)} untuk memakai voucher ini.`,
        });
        return;
      }

      const calculatedDiscount = calculateVoucherDiscount(rawVoucher, subtotal);
      if (calculatedDiscount <= 0) {
        setFeedback({
          type: "error",
          message: "Voucher ini tidak dapat memberikan potongan untuk pesanan Anda.",
        });
        return;
      }

      onApply(voucher, calculatedDiscount);
      setFeedback({
        type: "success",
        message: `Voucher ${voucher.code} berhasil diterapkan (-${formatRupiah(calculatedDiscount)}).`,
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Gagal memvalidasi kode voucher.",
      });
    } finally {
      setIsChecking(false);
    }
  };

  const handleRemove = () => {
    setCode("");
    setFeedback(null);
    onClear();
  };

  return (
    <section className="flex w-full flex-col gap-2">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-h3 font-medium text-primary">Voucher</h2>
        <p className="text-caption text-muted-foreground">
          Punya kode member atau kode promo? Masukkan di sini.
        </p>
      </div>

      <div className="flex w-full items-start gap-2">
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Masukkan Kode"
          disabled={Boolean(appliedVoucher)}
          className="h-11 flex-1 rounded-none border-border bg-card px-4 text-base text-foreground uppercase placeholder:normal-case placeholder:text-placeholder"
        />

        {appliedVoucher ? (
          <button
            type="button"
            onClick={handleRemove}
            className="flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1 border border-border bg-card px-4 text-base font-normal text-primary transition-colors hover:bg-secondary"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
            <span>Hapus</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={isChecking}
            onClick={() => void handleApply()}
            className="flex h-11 shrink-0 cursor-pointer items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {isChecking ? "Cek..." : "Terapkan"}
          </button>
        )}
      </div>

      {feedback ? (
        <p
          className={
            feedback.type === "success"
              ? "text-caption text-status-success-text"
              : "text-caption text-status-action-text"
          }
        >
          {feedback.message}
        </p>
      ) : appliedVoucher ? (
        <p className="text-caption text-status-success-text">
          Voucher {appliedVoucher.code} aktif (-{formatRupiah(discountAmount)}).
        </p>
      ) : null}
    </section>
  );
}
