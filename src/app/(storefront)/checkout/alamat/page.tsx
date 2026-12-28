"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MapPin, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/storefront/Header";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { Address } from "@/types/database";

function formatFullAddress(address: Address): string {
  const parts = [
    address.full_address,
    address.village ? `Desa/Kel. ${address.village}` : null,
    address.district ? `Kec. ${address.district}` : null,
    address.city,
    address.province,
    address.postal_code,
  ].filter(Boolean);

  return parts.join(", ");
}

function PilihAlamatContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isManageMode = searchParams.get("mode") === "manage";

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectingId, setSelectingId] = useState<string | null>(null);

  const loadAddresses = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let query = supabase
      .from("addresses")
      .select("*")
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });

    if (user) {
      query = query.eq("user_id", user.id);
    }

    const { data, error } = await query;

    if (error) {
      toast.error(`Gagal memuat alamat: ${error.message}`);
    } else {
      setAddresses((data as Address[]) ?? []);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  const handleSelectAddress = async (selected: Address) => {
    if (selectingId) return;
    setSelectingId(selected.id);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        await supabase
          .from("addresses")
          .update({ is_default: false })
          .eq("user_id", user.id);
      } else {
        await supabase
          .from("addresses")
          .update({ is_default: false })
          .is("user_id", null);
      }

      const { error } = await supabase
        .from("addresses")
        .update({ is_default: true })
        .eq("id", selected.id);

      if (isManageMode) {
        if (error) {
          toast.error(`Gagal mengubah alamat utama: ${error.message}`);
          return;
        }
        toast.success("Alamat utama berhasil diperbarui.");
        await loadAddresses();
        return;
      }

      if (error) {
        router.replace(`/checkout?addressId=${selected.id}`);
        return;
      }

      if (typeof window !== "undefined" && window.history.length > 1) {
        router.back();
      } else {
        router.replace("/checkout");
      }
    } catch {
      if (isManageMode) {
        toast.error("Terjadi kesalahan saat mengubah alamat utama.");
      } else {
        router.replace(`/checkout?addressId=${selected.id}`);
      }
    } finally {
      setSelectingId(null);
    }
  };

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-card pb-[calc(6rem+env(safe-area-inset-bottom))] text-foreground">
      <Header
        variant="subpage"
        title={isManageMode ? "Alamat Tersimpan" : "Pilih Alamat Pengiriman"}
        backHref={isManageMode ? "/akun" : undefined}
      />

      <div className="flex flex-col gap-2 px-4 py-4">
        {isLoading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="h-24 w-full animate-pulse border border-divider bg-muted"
            />
          ))
        ) : addresses.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <MapPin className="h-9 w-9 text-placeholder" strokeWidth={1.25} />
            <p className="text-h3 font-medium text-foreground">
              Belum ada alamat tersimpan
            </p>
            <p className="text-base text-muted-foreground">
              {isManageMode
                ? "Tambahkan alamat pengiriman Anda agar proses checkout lebih cepat."
                : "Tambahkan alamat pengiriman terlebih dahulu untuk melanjutkan checkout."}
            </p>
          </div>
        ) : (
          addresses.map((address) => {
            const isSelected = address.is_default;
            const editNext = isManageMode
              ? "/checkout/alamat?mode=manage"
              : "/checkout";
            return (
              <div
                key={address.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (selectingId === null) void handleSelectAddress(address);
                }}
                onKeyDown={(e) => {
                  if (
                    (e.key === "Enter" || e.key === " ") &&
                    selectingId === null
                  ) {
                    e.preventDefault();
                    void handleSelectAddress(address);
                  }
                }}
                className={cn(
                  "relative flex w-full cursor-pointer flex-col items-start gap-1 border p-2 text-left transition-colors",
                  selectingId !== null && "opacity-70",
                  isSelected
                    ? "border-primary bg-card"
                    : "border-divider bg-card hover:border-accent"
                )}
              >
                {isSelected ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 right-0 h-0 w-0 border-t-[20px] border-l-[20px] border-t-primary border-l-transparent"
                  />
                ) : null}

                <div className="flex w-full items-center justify-between gap-2 pr-4">
                  <div className="flex items-center gap-1.5">
                    {isSelected ? (
                      <Badge className="h-auto rounded-none border-0 bg-primary px-2 py-1 text-label font-semibold text-primary-foreground">
                        Utama
                      </Badge>
                    ) : null}
                  </div>

                  <Link
                    href={`/checkout/alamat/tambah?id=${address.id}&next=${encodeURIComponent(editNext)}`}
                    replace={!isManageMode}
                    onClick={(e) => e.stopPropagation()}
                    className="flex shrink-0 items-center gap-1 border border-border bg-background px-2 py-0.5 text-caption font-medium text-primary transition-colors hover:border-primary"
                  >
                    <Pencil className="h-3 w-3" strokeWidth={1.75} />
                    <span>Edit</span>
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-1 pr-5 text-base font-normal text-primary">
                  <span>{address.recipient_name}</span>
                  <span>{address.phone}</span>
                  <Badge className="h-auto rounded-none border-0 bg-accent px-2 py-1 text-label font-semibold text-primary-foreground">
                    {address.label}
                  </Badge>
                </div>

                <p className="text-base font-normal leading-normal text-muted-foreground">
                  {formatFullAddress(address)}
                </p>
              </div>
            );
          })
        )}
      </div>

      <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-divider bg-card">
        <div className="mx-auto max-w-md p-4">
          <Link
            href="/checkout/alamat/tambah?mode=new"
            className="flex h-11 w-full items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
          >
            Tambah Alamat Baru
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PilihAlamatPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-dvh max-w-md bg-card text-foreground">
          <Header variant="subpage" title="Alamat Tersimpan" backHref="/akun" />
          <div className="flex flex-col gap-2 p-4">
            <div className="h-24 w-full animate-pulse border border-divider bg-muted" />
          </div>
        </div>
      }
    >
      <PilihAlamatContent />
    </Suspense>
  );
}
