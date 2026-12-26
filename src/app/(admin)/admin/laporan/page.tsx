import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

export default function AdminLaporanPage() {
  return (
    <div className="flex flex-col">
      <AdminPageHeader title="Laporan" />
      <div className="flex flex-col gap-2 px-4 py-8 text-center">
        <p className="text-h3 font-medium text-primary">Laporan Keuangan</p>
        <p className="text-base text-muted-foreground">
          Halaman laporan penjualan dan keuangan akan segera tersedia.
        </p>
      </div>
    </div>
  );
}
