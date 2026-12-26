import { Header } from "@/components/storefront/Header";

export default function WishlistPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header variant="subpage" title="Wishlist" />
      <div className="mx-auto max-w-md px-4 py-12 text-center">
        <p className="text-base text-muted-foreground">
          Daftar wishlist Anda masih kosong.
        </p>
      </div>
    </div>
  );
}
