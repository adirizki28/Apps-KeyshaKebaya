import { Suspense, type ReactNode } from "react";
import { BottomNav } from "@/components/storefront/BottomNav";
import { CartProvider } from "@/components/storefront/CartProvider";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <main className="pb-20">{children}</main>
      <Suspense fallback={null}>
        <BottomNav />
      </Suspense>
    </CartProvider>
  );
}
