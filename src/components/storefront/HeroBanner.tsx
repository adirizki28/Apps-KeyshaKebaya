"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Banner } from "@/types/database";

export function HeroBannerSkeleton() {
  return (
    <div
      className="aspect-412/176 w-full animate-pulse bg-muted"
      aria-hidden="true"
    />
  );
}

export function HeroBanner() {
  const [banner, setBanner] = useState<Banner | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadBanner() {
      try {
        const supabase = createClient();
        const { data: banners, error } = await supabase
          .from("banners")
          .select("*")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .limit(1);

        if (!active) return;
        setBanner(
          !error && banners && banners.length > 0
            ? (banners[0] as Banner)
            : null
        );
      } catch {
        if (active) setBanner(null);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadBanner();
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) {
    return <HeroBannerSkeleton />;
  }

  if (!banner) {
    return (
      <div
        className="aspect-412/176 w-full bg-muted"
        role="img"
        aria-label="Banner promo belum tersedia"
      />
    );
  }

  const image = (
    <div className="relative aspect-412/176 w-full overflow-hidden bg-muted">
      <Image
        src={banner.image_url}
        alt={banner.alt_text ?? "Banner promo Keysha Kebaya"}
        fill
        priority
        sizes="(max-width: 448px) 100vw, 448px"
        className="object-cover"
      />
    </div>
  );

  if (banner.link_url) {
    return (
      <Link href={banner.link_url} className="block w-full">
        {image}
      </Link>
    );
  }

  return image;
}
