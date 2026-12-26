import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

export default function AdminVoucherPage() {
  return (
    <div className="flex flex-col">
      <AdminPageHeader title="Voucher" />
      <div className="flex flex-col gap-2 px-4 py-8 text-center">
        <p className="text-h3 font-medium text-primary">Voucher</p>
        <p className="text-base text-muted-foreground">
          Halaman manajemen kode voucher promo akan segera tersedia.
        </p>
      </div>
    </div>
  );
}
