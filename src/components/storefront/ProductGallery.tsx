"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface ProductGalleryProps {
  images: string[];
  productName: string;
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const validImages = Array.isArray(images) ? images.filter(Boolean) : [];
  const [selectedIndex, setSelectedIndex] = useState(0);

  const activeImage = validImages[selectedIndex] ?? null;

  return (
    <div className="relative aspect-4/5 w-full overflow-hidden bg-muted">
      {activeImage ? (
        <img
          src={activeImage}
          alt={productName}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-muted px-4 text-center text-base text-placeholder">
          Foto produk belum tersedia
        </div>
      )}

      {validImages.length > 1 ? (
        <div className="absolute right-0 bottom-5 left-0 flex items-center justify-center gap-4 overflow-x-auto px-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {validImages.map((src, index) => {
            const isActive = index === selectedIndex;
            return (
              <button
                key={`${src}-${index}`}
                type="button"
                onClick={() => setSelectedIndex(index)}
                aria-label={`Lihat foto ${index + 1} dari ${productName}`}
                aria-pressed={isActive}
                className={cn(
                  "relative shrink-0 overflow-hidden bg-card transition-all",
                  isActive
                    ? "size-20 border-[2.5px] border-primary"
                    : "size-16 border-2 border-divider opacity-90 hover:opacity-100"
                )}
              >
                <img
                  src={src}
                  alt={`${productName} ${index + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
