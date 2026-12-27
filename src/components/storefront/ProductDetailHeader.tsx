"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Header } from "@/components/storefront/Header";
import { createClient } from "@/lib/supabase/client";

export interface ProductDetailHeaderProps {
  productId: string;
  productSlug: string;
}

export function ProductDetailHeader({
  productId,
  productSlug,
}: ProductDetailHeaderProps) {
  const router = useRouter();
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadWishlistStatus() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active || !user) return;

      const { data, error } = await supabase
        .from("wishlists")
        .select("id")
        .eq("user_id", user.id)
        .eq("product_id", productId)
        .maybeSingle();

      if (!active || error) return;
      setIsWishlisted(Boolean(data));
    }

    void loadWishlistStatus();
    return () => {
      active = false;
    };
  }, [productId]);

  const handleToggleWishlist = async () => {
    if (isToggling) return;

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/produk/${productSlug}`)}`);
      return;
    }

    const nextWishlisted = !isWishlisted;
    setIsToggling(true);
    setIsWishlisted(nextWishlisted);

    try {
      if (nextWishlisted) {
        const { error } = await supabase.from("wishlists").upsert(
          {
            user_id: user.id,
            product_id: productId,
          },
          { onConflict: "user_id,product_id" }
        );

        if (error) {
          throw error;
        }
        toast.success("Produk ditambahkan ke wishlist.");
      } else {
        const { error } = await supabase
          .from("wishlists")
          .delete()
          .eq("user_id", user.id)
          .eq("product_id", productId);

        if (error) {
          throw error;
        }
        toast.success("Produk dihapus dari wishlist.");
      }
    } catch (err) {
      setIsWishlisted(!nextWishlisted);
      const message =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: string }).message)
          : "";
      if (message.toLowerCase().includes("wishlists")) {
        toast.error("Tabel wishlist belum tersedia di Supabase.");
      } else {
        toast.error("Gagal memperbarui wishlist. Silakan coba lagi.");
      }
    } finally {
      setIsToggling(false);
    }
  };

  return (
    <Header
      variant="detail"
      title="Detail Produk"
      backHref="/"
      isWishlisted={isWishlisted}
      onWishlistToggle={() => void handleToggleWishlist()}
    />
  );
}
