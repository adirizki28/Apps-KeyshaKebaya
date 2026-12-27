import { Header } from "@/components/storefront/Header";
import { WishlistClient } from "@/components/storefront/WishlistClient";

export default function WishlistPage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Header variant="subpage" title="Wishlist" />
      <WishlistClient />
    </div>
  );
}
