import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

export default function AdminPengaturanPage() {
  return (
    <div className="flex flex-col">
      <AdminPageHeader title="Pengaturan" />
      <div className="flex flex-col gap-2 px-4 py-8 text-center">
        <p className="text-h3 font-medium text-primary">Pengaturan Toko</p>
        <p className="text-base text-muted-foreground">
          Halaman pengaturan toko akan segera tersedia.
        </p>
      </div>
    </div>
  );
}
