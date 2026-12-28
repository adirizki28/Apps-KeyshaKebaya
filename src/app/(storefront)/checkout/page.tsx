"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
import { calculateVoucherDiscount } from "@/lib/admin-voucher";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/utils";
import type { Address, PaymentMethod, Voucher } from "@/types/database";

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const addressIdParam = searchParams.get("addressId");

  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();

  const [address, setAddress] = useState<Address | null>(null);
  const [addressLoading, setAddressLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [selectedShipping, setSelectedShipping] =
    useState<ShippingRateOption | null>(null);
  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [paymentMethodsLoading, setPaymentMethodsLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodCode | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadPaymentMethods() {
      setPaymentMethodsLoading(true);
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("payment_methods")
          .select("*")
          .eq("is_active", true)
          .order("sort_order", { ascending: true });

        if (!active) return;

        if (error || !data) {
          setPaymentMethods([]);
          setPaymentMethod(null);
          return;
        }

        const list = (data as PaymentMethod[]).filter((m) => m.code);
        setPaymentMethods(list);
        setPaymentMethod((current) => {
          if (
            current &&
            list.some((m) => m.code.toLowerCase() === current.toLowerCase())
          ) {
            return current;
          }
          return list.length > 0 ? list[0].code.toLowerCase() : null;
        });
      } catch {
        if (active) {
          setPaymentMethods([]);
          setPaymentMethod(null);
        }
      } finally {
        if (active) setPaymentMethodsLoading(false);
      }
    }

    void loadPaymentMethods();
    return () => {
      active = false;
    };
  }, []);

  const totalPanels = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  // 350 gram per panel sebagai default estimasi berat
  const billedWeightKg = useMemo(() => {
    const totalGrams = items.reduce(
      (sum, item) =>
        sum + (item.weight_grams > 0 ? item.weight_grams : 350) * item.quantity,
      0
    );
    return Math.max(1, Math.ceil(totalGrams / 1000));
  }, [items]);

  useEffect(() => {
    let active = true;

    async function loadAddress() {
      setAddressLoading(true);
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!active) return;

        if (!user) {
          setIsAuthenticated(false);
          setAddress(null);
          return;
        }

        setIsAuthenticated(true);

        if (addressIdParam) {
          const { data } = await supabase
            .from("addresses")
            .select("*")
            .eq("id", addressIdParam)
            .eq("user_id", user.id)
            .maybeSingle();

          if (!active) return;
          if (data) {
            setAddress(data as Address);
            return;
          }
        }

        const { data } = await supabase
          .from("addresses")
          .select("*")
          .eq("user_id", user.id)
          .order("is_default", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(1);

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

  // Hitung ulang diskon jika subtotal berubah (aman dari NaN)
  const effectiveDiscount = useMemo(() => {
    if (!appliedVoucher) return 0;
    return calculateVoucherDiscount(
      appliedVoucher as unknown as Record<string, unknown>,
      subtotal
    );
  }, [appliedVoucher, subtotal]);

  const shippingCost = Number.isFinite(selectedShipping?.price)
    ? (selectedShipping?.price ?? 0)
    : 0;
  const total = Math.max(0, subtotal - effectiveDiscount + shippingCost);

  const canPay =
    !isSubmitting &&
    items.length > 0 &&
    Boolean(address) &&
    Boolean(selectedShipping) &&
    Boolean(paymentMethod);

  const handlePayNow = async () => {
    if (!canPay || !address || !selectedShipping || !paymentMethod) return;

    setIsSubmitting(true);
    try {
      const fullAddress = [
        address.full_address,
        address.village ? `Desa/Kel. ${address.village}` : null,
        address.district ? `Kec. ${address.district}` : null,
      ]
        .filter(Boolean)
        .join(", ");

      const res = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
          })),
          address: {
            recipient_name: address.recipient_name,
            phone: address.phone,
            full_address: fullAddress,
            city: address.city,
            province: address.province,
            postal_code: address.postal_code,
          },
          shipping: {
            courier_code: selectedShipping.courier_code,
            courier_name: selectedShipping.courier_name,
            courier_service: selectedShipping.service_code,
            service_name: selectedShipping.service_name,
            price: selectedShipping.price,
          },
          payment_method: paymentMethod,
          voucher_code: appliedVoucher?.code ?? null,
          discount_amount: effectiveDiscount,
        }),
      });

      const data = (await res.json()) as {
        orderId?: string;
        error?: string;
      };

      if (res.status === 401) {
        toast.error("Silakan login terlebih dahulu untuk membayar.");
        router.push("/login?next=/checkout");
        return;
      }

      if (!res.ok || !data.orderId) {
        toast.error(data.error ?? "Gagal membuat pesanan. Silakan coba lagi.");
        return;
      }

      clearCart();
      router.push(`/pesanan/${data.orderId}/bayar`);
    } catch {
      toast.error("Terjadi kesalahan saat memproses pembayaran.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-card pb-[calc(4.75rem+env(safe-area-inset-bottom))] text-foreground">
      <Header variant="subpage" title="Checkout" />

      <div className="flex flex-col gap-6 px-4 py-4">
        {/* 1. Alamat Pengiriman */}
        <CheckoutAddress
          address={address}
          loading={addressLoading}
          isAuthenticated={isAuthenticated}
        />

        {/* 2. Pesanan */}
        <section className="flex w-full flex-col gap-2">
          <h2 className="text-h3 font-medium text-primary">Pesanan</h2>

          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 border-y border-divider py-8 text-center">
              <p className="text-base text-muted-foreground">
                Keranjang Anda masih kosong.
              </p>
              <Link
                href="/"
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
                    showRemove={false}
                    className="bg-card"
                    onDecrement={() =>
                      updateQuantity(item.id, item.quantity - 1)
                    }
                    onIncrement={() =>
                      updateQuantity(item.id, item.quantity + 1)
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. Pilihan Pengiriman */}
        <CheckoutShipping
          postalCode={address?.postal_code ?? null}
          items={items}
          selectedRate={selectedShipping}
          onSelect={setSelectedShipping}
          onRatesUpdated={(nextRates) => {
            setSelectedShipping((current) => {
              if (nextRates.length === 0) return null;
              if (!current) return nextRates[0];
              const matched = nextRates.find(
                (r) =>
                  r.courier_code === current.courier_code &&
                  r.service_code === current.service_code
              );
              return matched ?? nextRates[0];
            });
          }}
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
          methods={paymentMethods}
          loading={paymentMethodsLoading}
          selectedMethod={paymentMethod}
          onSelect={setPaymentMethod}
        />

        {/* 6. Rincian Pesanan */}
        <section className="flex w-full flex-col gap-2">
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
                <span className="text-placeholder">
                  Ongkos Kirim ({totalPanels} panel / {billedWeightKg} kg)
                </span>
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
        <div className="mx-auto max-w-md px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <button
            type="button"
            disabled={!canPay}
            onClick={() => void handlePayNow()}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ShieldCheck className="h-5 w-5" strokeWidth={1.5} />
            <span>{isSubmitting ? "Memproses Pesanan..." : "Bayar Sekarang"}</span>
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
        <div className="mx-auto min-h-dvh max-w-md bg-card text-foreground">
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
