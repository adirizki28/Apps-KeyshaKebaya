"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { buildWhatsAppUrl } from "@/lib/order-utils";
import { createClient } from "@/lib/supabase/client";

export interface InfoPageActionsProps {
  whatsappMessage: string;
}

export function InfoPageActions({ whatsappMessage }: InfoPageActionsProps) {
  const [waNumber, setWaNumber] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadWa() {
      const supabase = createClient();
      const { data } = await supabase
        .from("store_settings")
        .select("whatsapp_number")
        .eq("id", 1)
        .maybeSingle();

      if (!active) return;
      if (data?.whatsapp_number) {
        setWaNumber(String(data.whatsapp_number));
      }
    }

    void loadWa();
    return () => {
      active = false;
    };
  }, []);

  const waUrl = buildWhatsAppUrl(waNumber, whatsappMessage);

  return (
    <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-divider bg-card">
      <div className="mx-auto grid max-w-md grid-cols-2 gap-2 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {waUrl ? (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 items-center justify-center bg-transparent px-5 text-base font-normal whitespace-nowrap text-primary transition-opacity hover:opacity-70"
          >
            Hubungi Admin
          </a>
        ) : (
          <button
            type="button"
            onClick={() =>
              toast.info("Nomor WhatsApp admin belum diatur di toko.")
            }
            className="flex h-11 cursor-pointer items-center justify-center bg-transparent px-5 text-base font-normal whitespace-nowrap text-primary transition-opacity hover:opacity-70"
          >
            Hubungi Admin
          </button>
        )}

        <Link
          href="/"
          className="flex h-11 items-center justify-center bg-primary px-5 text-base font-normal whitespace-nowrap text-primary-foreground transition-opacity hover:opacity-90"
        >
          Belanja Sekarang
        </Link>
      </div>
    </div>
  );
}
