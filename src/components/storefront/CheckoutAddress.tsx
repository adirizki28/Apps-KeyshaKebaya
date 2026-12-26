"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";
import type { Address } from "@/types/database";

export interface CheckoutAddressProps {
  address: Address | null;
  loading?: boolean;
  isAuthenticated?: boolean;
}

function formatAddressLine(address: Address): string {
  return [
    address.full_address,
    address.village ? `Desa/Kel. ${address.village}` : null,
    address.district ? `Kec. ${address.district}` : null,
    address.city,
    address.province,
    address.postal_code,
  ]
    .filter(Boolean)
    .join(", ");
}

export function CheckoutAddress({
  address,
  loading = false,
  isAuthenticated = true,
}: CheckoutAddressProps) {
  return (
    <section className="flex w-full flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-h3 font-medium text-primary">Alamat Pengiriman</h2>
        {address ? (
          <Link
            href="/checkout/alamat"
            className="px-2 py-1 text-base font-normal text-primary transition-colors hover:text-muted-foreground"
          >
            Ganti
          </Link>
        ) : null}
      </div>

      {loading ? (
        <div className="flex flex-col gap-2">
          <div className="h-4 w-48 animate-pulse bg-muted" />
          <div className="h-4 w-full animate-pulse bg-muted" />
        </div>
      ) : address ? (
        <div className="flex flex-col gap-1 text-base font-normal">
          <div className="flex flex-wrap items-center gap-1.5 text-primary">
            <span>{address.recipient_name}</span>
            <span>{address.phone}</span>
          </div>
          <p className="text-placeholder">{formatAddressLine(address)}</p>
        </div>
      ) : !isAuthenticated ? (
        <div className="flex flex-col gap-3 border border-border bg-background p-3">
          <div className="flex items-start gap-2 text-base text-muted-foreground">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              strokeWidth={1.5}
            />
            <p>
              Silakan masuk terlebih dahulu untuk menggunakan atau menambahkan
              alamat pengiriman.
            </p>
          </div>
          <Link
            href="/login?next=/checkout"
            className="flex h-10 w-full items-center justify-center bg-primary px-4 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
          >
            Masuk untuk Isi Alamat
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-3 border border-border bg-background p-3">
          <div className="flex items-start gap-2 text-base text-muted-foreground">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              strokeWidth={1.5}
            />
            <p>
              Anda belum menambahkan alamat pengiriman. Silakan isi alamat
              terlebih dahulu untuk menghitung ongkos kirim.
            </p>
          </div>
          <Link
            href="/checkout/alamat/tambah?next=/checkout"
            className="flex h-10 w-full items-center justify-center bg-primary px-4 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
          >
            Tambah Alamat
          </Link>
        </div>
      )}
    </section>
  );
}
