"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin } from "lucide-react";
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

export default function PilihAlamatPage() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectingId, setSelectingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAddresses() {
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

      if (!active) return;

      if (error) {
        toast.error(`Gagal memuat alamat: ${error.message}`);
      } else {
        setAddresses((data as Address[]) ?? []);
      }
      setIsLoading(false);
    }

    void loadAddresses();
    return () => {
      active = false;
    };
  }, []);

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

      if (error) {
        // Fallback lewat query param jika update terhalang RLS
        router.push(`/checkout?addressId=${selected.id}`);
        return;
      }

      router.push("/checkout");
    } catch {
      router.push(`/checkout?addressId=${selected.id}`);
    } finally {
      setSelectingId(null);
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-md bg-card pb-24 text-foreground">
      <Header variant="subpage" title="Pilih Alamat Pengiriman" />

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
              Tambahkan alamat pengiriman terlebih dahulu untuk melanjutkan
              checkout.
            </p>
          </div>
        ) : (
          addresses.map((address) => {
            const isSelected = address.is_default;
            return (
              <button
                key={address.id}
                type="button"
                disabled={selectingId !== null}
                onClick={() => void handleSelectAddress(address)}
                className={cn(
                  "relative flex w-full cursor-pointer flex-col items-start gap-1 border p-2 text-left transition-colors disabled:opacity-70",
                  isSelected
                    ? "border-primary bg-card"
                    : "border-divider bg-card hover:border-accent"
                )}
              >
                {isSelected ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="absolute top-0 right-0 h-0 w-0 border-t-[20px] border-l-[20px] border-t-primary border-l-transparent"
                    />
                    <Badge className="h-auto rounded-none border-0 bg-primary px-2 py-1 text-label font-semibold text-primary-foreground">
                      Utama
                    </Badge>
                  </>
                ) : null}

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
              </button>
            );
          })
        )}
      </div>

      <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-divider bg-card">
        <div className="mx-auto max-w-md p-4">
          <Link
            href="/checkout/alamat/tambah"
            className="flex h-11 w-full items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
          >
            Tambah Alamat Baru
          </Link>
        </div>
      </div>
    </div>
  );
}
