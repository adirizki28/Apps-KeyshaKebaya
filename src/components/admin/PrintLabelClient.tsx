"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

export interface PrintLabelProps {
  orderNumber: string;
  courierLabel: string;
  serviceLabel: string;
  trackingNumber: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  senderName: string;
  senderPhone: string;
  senderAddress: string;
  orderId: string;
  items: Array<{ name: string; quantity: number }>;
}

export function PrintLabelClient(props: PrintLabelProps) {
  return (
    <div className="flex flex-col items-center gap-4 py-2 print:p-0">
      <style>{`
        @media print {
          @page {
            size: 100mm 150mm;
            margin: 0;
          }
          body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
          }
        }
      `}</style>

      {/* Toolbar Non-Print */}
      <div className="flex w-full items-center justify-between gap-2 print:hidden">
        <Link
          href={`/admin/pesanan/${props.orderId}`}
          className="flex h-10 items-center gap-1.5 border border-border bg-card px-3 text-base text-primary"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          <span>Kembali</span>
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="flex h-10 cursor-pointer items-center gap-1.5 bg-primary px-4 text-base text-primary-foreground"
        >
          <Printer className="h-4 w-4" strokeWidth={1.75} />
          <span>Cetak Sekarang</span>
        </button>
      </div>

      {/* Label Thermal 100x150mm (A6) */}
      <div className="w-full max-w-[380px] border-2 border-black bg-white p-4 text-black print:h-[150mm] print:w-[100mm] print:max-w-none print:border-2">
        {/* Header Brand + Kurir */}
        <div className="flex items-start justify-between border-b-2 border-black pb-2">
          <div>
            <img
              src="/logo.svg"
              alt="Keysha Kebaya"
              className="mb-1 h-7 w-auto object-contain"
            />
            <p className="text-[10px]">No. Pesanan: {props.orderNumber}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold uppercase">{props.courierLabel}</p>
            {props.serviceLabel ? (
              <p className="text-[10px] font-semibold uppercase">
                {props.serviceLabel}
              </p>
            ) : null}
          </div>
        </div>

        {/* Nomor Resi Besar */}
        <div className="border-b-2 border-black py-3 text-center">
          <p className="text-[9px] font-semibold tracking-widest uppercase">
            Nomor Resi
          </p>
          <p className="mt-1 font-mono text-xl font-bold tracking-wider break-all">
            {props.trackingNumber || "-"}
          </p>
        </div>

        {/* Penerima */}
        <div className="border-b border-black py-2.5 text-[11px] leading-snug">
          <p className="mb-0.5 text-[9px] font-bold tracking-wider uppercase">
            Penerima
          </p>
          <p className="font-bold">
            {props.recipientName} ({props.recipientPhone})
          </p>
          <p className="mt-0.5">{props.recipientAddress}</p>
        </div>

        {/* Pengirim */}
        <div className="border-b border-black py-2.5 text-[10px] leading-snug">
          <p className="mb-0.5 text-[9px] font-bold tracking-wider uppercase">
            Pengirim
          </p>
          <p className="font-bold">
            {props.senderName} ({props.senderPhone})
          </p>
          <p className="mt-0.5">{props.senderAddress}</p>
        </div>

        {/* Ringkasan Item */}
        <div className="pt-2.5 text-[10px] leading-snug">
          <p className="mb-1 text-[9px] font-bold tracking-wider uppercase">
            Isi Paket ({props.items.reduce((s, i) => s + i.quantity, 0)} Panel)
          </p>
          <ul className="flex flex-col gap-0.5">
            {props.items.map((item, idx) => (
              <li key={idx} className="flex justify-between gap-2">
                <span className="truncate">{item.name}</span>
                <span className="shrink-0 font-bold">x {item.quantity}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
