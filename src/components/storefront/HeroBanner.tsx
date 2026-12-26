import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Banner } from "@/types/database";

export function HeroBannerSkeleton() {
  return (
    <div
      className="aspect-412/176 w-full animate-pulse bg-muted"
      aria-hidden="true"
    />
  );
}

export async function HeroBanner() {
  const supabase = await createClient();
  const { data: banners, error } = await supabase
    .from("banners")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .limit(1);

  const banner: Banner | null =
    !error && banners && banners.length > 0 ? (banners[0] as Banner) : null;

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
