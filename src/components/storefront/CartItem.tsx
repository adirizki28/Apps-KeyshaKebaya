"use client";

import { Trash2 } from "lucide-react";
import { cn, formatRupiah } from "@/lib/utils";

export interface CartItemProps {
  id: string;
  name: string;
  image: string | null;
  price: number;
  quantity: number;
  stock: number;
  onIncrement: () => void;
  onDecrement: () => void;
  onRemove: () => void;
  onReplace?: () => void;
  className?: string;
}

export function CartItem({
  name,
  image,
  price,
  quantity,
  stock,
  onIncrement,
  onDecrement,
  onRemove,
  onReplace,
  className,
}: CartItemProps) {
  const canDecrement = quantity > 1;
  const canIncrement = quantity < stock;

  return (
    <div
      className={cn(
        "flex w-full items-center justify-between gap-3 bg-background",
        className
      )}
    >
      {/* Thumbnail + Info */}
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="relative size-[82px] shrink-0 overflow-hidden bg-muted">
          {image ? (
            <img
              src={image}
              alt={name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center px-1 text-center text-label text-placeholder">
              No Image
            </div>
          )}
        </div>

        <div className="flex h-[82px] min-w-0 flex-1 flex-col items-start justify-between">
          <div className="flex w-full flex-col gap-1">
            <p className="truncate text-h3 font-medium text-primary">{name}</p>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 text-caption font-normal text-muted-foreground">
                <span className="whitespace-nowrap">1 Panel (1,5×2,5m)</span>
                <span
                  className="size-1 shrink-0 bg-divider"
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap">1 Kebaya</span>
              </div>

              {onReplace ? (
                <button
                  type="button"
                  onClick={onReplace}
                  className="cursor-pointer px-2 py-0.5 text-base font-normal text-primary transition-colors hover:text-muted-foreground"
                >
                  Ganti
                </button>
              ) : (
                <span className="px-2 py-0.5 text-base font-normal text-primary">
                  Ganti
                </span>
              )}
            </div>
          </div>

          <p className="text-base font-normal text-primary">
            {formatRupiah(price)}
          </p>
        </div>
      </div>

      {/* Trash + Quantity Stepper */}
      <div className="flex h-[82px] shrink-0 flex-col items-end justify-between">
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Hapus ${name} dari keranjang`}
          className="cursor-pointer p-0.5 text-muted-foreground transition-colors hover:text-destructive"
        >
          <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.5} />
        </button>

        <div className="flex items-center">
          <button
            type="button"
            onClick={onDecrement}
            disabled={!canDecrement}
            aria-label="Kurangi jumlah"
            className="cursor-pointer px-2 py-1 text-h2 font-normal text-primary transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-30"
          >
            -
          </button>
          <span className="min-w-[24px] px-1 py-1 text-center text-h3 font-medium text-primary">
            {quantity}
          </span>
          <button
            type="button"
            onClick={onIncrement}
            disabled={!canIncrement}
            aria-label="Tambah jumlah"
            className="cursor-pointer px-2 py-1 text-h2 font-normal text-primary transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-30"
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}
