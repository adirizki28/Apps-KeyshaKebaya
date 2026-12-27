import { Suspense, type ReactNode } from "react";
import { BottomNav } from "@/components/storefront/BottomNav";
import { CartProvider } from "@/components/storefront/CartProvider";
import { StorefrontMain } from "@/components/storefront/StorefrontMain";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <Suspense fallback={<main>{children}</main>}>
        <StorefrontMain>{children}</StorefrontMain>
      </Suspense>
      <Suspense fallback={null}>
        <BottomNav />
      </Suspense>
    </CartProvider>
  );
}
