import { Suspense, type ReactNode } from "react";
import { BottomNav } from "@/components/storefront/BottomNav";
import { CartProvider } from "@/components/storefront/CartProvider";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <main className="pb-[calc(5rem+env(safe-area-inset-bottom))]">{children}</main>
      <Suspense fallback={null}>
        <BottomNav />
      </Suspense>
    </CartProvider>
  );
}
