"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import type { ShippingRateOption } from "@/app/api/shipping/rates/route";
import { CartItem } from "@/components/storefront/CartItem";
import { useCart } from "@/components/storefront/CartProvider";
import { CheckoutAddress } from "@/components/storefront/CheckoutAddress";
import {
  CheckoutPayment,
  type PaymentMethodCode,
} from "@/components/storefront/CheckoutPayment";
import { CheckoutShipping } from "@/components/storefront/CheckoutShipping";
import { CheckoutVoucher } from "@/components/storefront/CheckoutVoucher";
import { Header } from "@/components/storefront/Header";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/utils";
import type { Address, Voucher } from "@/types/database";

function CheckoutContent() {
  const searchParams = useSearchParams();
  const addressIdParam = searchParams.get("addressId");

  const { items, subtotal, updateQuantity, removeItem } = useCart();

  const [address, setAddress] = useState<Address | null>(null);
  const [addressLoading, setAddressLoading] = useState(true);

  const [selectedShipping, setSelectedShipping] =
    useState<ShippingRateOption | null>(null);
  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodCode | null>(
    null
  );

  const totalWeightGrams = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + (item.weight_grams || 500) * item.quantity,
        0
      ),
    [items]
  );

  useEffect(() => {
    let active = true;

    async function loadAddress() {
      setAddressLoading(true);
      try {
        const supabase = createClient();

        if (addressIdParam) {
          const { data } = await supabase
            .from("addresses")
            .select("*")
            .eq("id", addressIdParam)
            .maybeSingle();

          if (!active) return;
          if (data) {
            setAddress(data as Address);
            setAddressLoading(false);
            return;
          }
        }

        const {
          data: { user },
        } = await supabase.auth.getUser();

        let query = supabase
          .from("addresses")
          .select("*")
          .order("is_default", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(1);

        if (user) {
          query = query.eq("user_id", user.id);
        }

        const { data } = await query;

        if (!active) return;
        setAddress(data && data.length > 0 ? (data[0] as Address) : null);
      } catch {
        if (active) setAddress(null);
      } finally {
        if (active) setAddressLoading(false);
      }
    }

    void loadAddress();
    return () => {
      active = false;
    };
  }, [addressIdParam]);

  // Reset pilihan pengiriman saat alamat berubah kode pos
  useEffect(() => {
    setSelectedShipping(null);
  }, [address?.postal_code]);

  // Hitung ulang diskon jika subtotal berubah
  const effectiveDiscount = useMemo(() => {
    if (!appliedVoucher) return 0;
    if (subtotal < appliedVoucher.min_purchase) return 0;

    let calc =
      appliedVoucher.discount_type === "percentage"
        ? Math.round((subtotal * appliedVoucher.discount_value) / 100)
        : appliedVoucher.discount_value;

    if (appliedVoucher.max_discount !== null) {
      calc = Math.min(calc, appliedVoucher.max_discount);
    }

    return Math.min(calc, subtotal);
  }, [appliedVoucher, subtotal]);

  const shippingCost = selectedShipping?.price ?? 0;
  const total = Math.max(0, subtotal + shippingCost - effectiveDiscount);

  const canPay =
    items.length > 0 &&
    Boolean(address) &&
    Boolean(selectedShipping) &&
    Boolean(paymentMethod);

  const handlePayNow = () => {
    if (!canPay) return;
    toast.success(
      `Pesanan siap dibayar sebesar ${formatRupiah(total)} via ${paymentMethod}.`
    );
  };

  return (
    <div className="mx-auto min-h-screen max-w-md bg-card pb-24 text-foreground">
      <Header variant="subpage" title="Checkout" />

      <div className="flex flex-col gap-6 px-4 py-4">
        {/* 1. Alamat Pengiriman */}
        <CheckoutAddress address={address} loading={addressLoading} />

        {/* 2. Pesanan */}
        <section className="flex w-full flex-col gap-2">
          <h2 className="text-h3 font-medium text-primary">Pesanan</h2>

          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 border-y border-divider py-8 text-center">
              <p className="text-base text-muted-foreground">
                Keranjang Anda masih kosong.
              </p>
              <Link
                href="/katalog"
                className="flex h-10 items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground"
              >
                Pilih Produk
              </Link>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-divider border-y border-divider">
              {items.map((item) => (
                <div key={item.id} className="py-3">
                  <CartItem
                    id={item.id}
                    name={item.name}
                    image={item.image}
                    price={item.price}
                    quantity={item.quantity}
                    stock={item.stock}
                    className="bg-card"
                    onDecrement={() =>
                      updateQuantity(item.id, item.quantity - 1)
                    }
                    onIncrement={() =>
                      updateQuantity(item.id, item.quantity + 1)
                    }
                    onRemove={() => removeItem(item.id)}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. Pilihan Pengiriman */}
        <CheckoutShipping
          postalCode={address?.postal_code ?? null}
          weightGrams={totalWeightGrams}
          selectedRate={selectedShipping}
          onSelect={setSelectedShipping}
        />

        {/* 4. Voucher */}
        <CheckoutVoucher
          subtotal={subtotal}
          appliedVoucher={appliedVoucher}
          discountAmount={effectiveDiscount || discountAmount}
          onApply={(voucher, amount) => {
            setAppliedVoucher(voucher);
            setDiscountAmount(amount);
          }}
          onClear={() => {
            setAppliedVoucher(null);
            setDiscountAmount(0);
          }}
        />

        {/* 5. Metode Pembayaran */}
        <CheckoutPayment
          selectedMethod={paymentMethod}
          onSelect={setPaymentMethod}
        />

        {/* 6. Rincian Pesanan */}
        <section className="flex w-full flex-col gap-2 pb-4">
          <h2 className="text-h3 font-medium text-primary">Rincian Pesanan</h2>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1 text-base font-normal">
              <div className="flex items-center justify-between">
                <span className="text-placeholder">Subtotal</span>
                <span className="text-primary">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-placeholder">Diskon</span>
                <span className="text-primary">
                  {effectiveDiscount > 0
                    ? `- ${formatRupiah(effectiveDiscount)}`
                    : formatRupiah(0)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-placeholder">Ongkos Kirim</span>
                <span className="text-primary">
                  {formatRupiah(shippingCost)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between text-h3 font-medium text-primary">
              <span>Total</span>
              <span>{formatRupiah(total)}</span>
            </div>
          </div>
        </section>
      </div>

      {/* Sticky Bottom Bar */}
      <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-divider bg-card">
        <div className="mx-auto max-w-md p-4">
          <button
            type="button"
            disabled={!canPay}
            onClick={handlePayNow}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ShieldCheck className="h-5 w-5" strokeWidth={1.5} />
            <span>Bayar Sekarang</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-screen max-w-md bg-card text-foreground">
          <Header variant="subpage" title="Checkout" />
          <div className="flex flex-col gap-4 p-4">
            <div className="h-20 w-full animate-pulse bg-muted" />
            <div className="h-28 w-full animate-pulse bg-muted" />
            <div className="h-24 w-full animate-pulse bg-muted" />
          </div>
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
