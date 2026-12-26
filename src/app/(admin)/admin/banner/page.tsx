import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

export default function AdminBannerPage() {
  return (
    <div className="flex flex-col">
      <AdminPageHeader title="Banner Promo" />
      <div className="flex flex-col gap-2 px-4 py-8 text-center">
        <p className="text-h3 font-medium text-primary">Banner Promo</p>
        <p className="text-base text-muted-foreground">
          Halaman manajemen banner promo beranda akan segera tersedia.
        </p>
      </div>
    </div>
  );
}
