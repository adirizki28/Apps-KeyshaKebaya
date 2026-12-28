import { CircleCheck, CircleX } from "lucide-react";
import { Header } from "@/components/storefront/Header";
import { InfoPageActions } from "@/components/storefront/InfoPageActions";

const ELIGIBLE_CATEGORIES = [
  {
    title: "Kain Cacat Produksi",
    description:
      "Robek, cacat tenun/bordir parah, noda permanen yang tidak bisa hilang.",
  },
  {
    title: "Salah Kirim Motif / Warna",
    description:
      "Barang yang datang tidak sesuai dengan yang dipesan di invoice.",
  },
  {
    title: "Salah Jumlah",
    description: "Pesanan kurang panel dari yang seharusnya diterima.",
  },
] as const;

const MAIN_REQUIREMENTS = [
  {
    title: "Wajib Video Unboxing",
    description:
      "Rekaman video tanpa jeda saat membuka paket pertama kali (sebelum kemasan luar disobek).",
  },
  {
    title: "Kondisi Kain Harus Utuh",
    description:
      "Kain belum dipotong, belum dicuci, belum dijahit, dan belum diberi tanda pensil/kapur jahit.",
  },
  {
    title: "Batas Waktu Maksimal",
    description:
      'Maksimal 2 × 24 jam sejak paket dinyatakan "Diterima" oleh kurir.',
  },
] as const;

const NON_ELIGIBLE_ITEMS = [
  {
    title: "Perubahan Pikiran",
    description:
      "Ganti motif atau warna setelah kain sudah dikirim sesuai invoice.",
  },
  {
    title: "Kain Sudah Dipotong/Dijahit",
    description:
      "Segala bentuk perubahan fisik pada kain menggugurkan garansi retur.",
  },
  {
    title: "Beda Persepsi Warna Tipis",
    description:
      "Sedikit perbedaan warna akibat efek pencahayaan layar HP pembeli (selama motif dan warna dasar sama).",
  },
] as const;

const RETURN_STEPS = [
  {
    number: 1,
    text: "Hubungi Admin melalui tombol Hubungi Admin via WhatsApp.",
  },
  {
    number: 2,
    text: "Kirimkan nomor invoice, bukti foto kain, dan video unboxing utuh.",
  },
  {
    number: 3,
    text: "Jika disetujui, kirim balik kain ke alamat toko (ongkos kirim retur akan diganti jika kesalahan dari pihak toko).",
  },
] as const;

export default function KetentuanReturPage() {
  return (
    <div className="mx-auto min-h-[100dvh] max-w-md bg-card pb-[calc(5.25rem+env(safe-area-inset-bottom))] text-foreground">
      <Header
        variant="subpage"
        title="Syarat & Ketentuan Retur"
        backHref="/akun"
      />

      <div className="flex flex-col gap-6 px-4 py-6">
        {/* Kategori yang BISA Diretur */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h2 className="text-h3 font-medium text-primary">
              Kategori yang BISA Diretur
            </h2>
            <div className="h-px w-full bg-divider" aria-hidden="true" />
          </div>

          <div className="flex flex-col gap-3">
            {ELIGIBLE_CATEGORIES.map((item) => (
              <div key={item.title} className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <CircleCheck
                    className="size-4 shrink-0 text-primary"
                    strokeWidth={1.5}
                  />
                  <p className="text-base font-normal text-primary">
                    {item.title}
                  </p>
                </div>
                <p className="text-base leading-[1.5] font-normal text-placeholder">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Syarat Utama Retur (Wajib Dipenuhi!) */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h2 className="text-h3 font-medium text-primary">
              Syarat Utama Retur (Wajib Dipenuhi!)
            </h2>
            <div className="h-px w-full bg-divider" aria-hidden="true" />
          </div>

          <div className="flex flex-col gap-3">
            {MAIN_REQUIREMENTS.map((item) => (
              <div key={item.title} className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <CircleCheck
                    className="size-4 shrink-0 text-primary"
                    strokeWidth={1.5}
                  />
                  <p className="text-base font-normal text-primary">
                    {item.title}
                  </p>
                </div>
                <p className="text-base leading-[1.5] font-normal text-placeholder">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Hal yang TIDAK BISA Diretur */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h2 className="text-h3 font-medium text-primary">
              Hal yang TIDAK BISA Diretur
            </h2>
            <div className="h-px w-full bg-divider" aria-hidden="true" />
          </div>

          <div className="flex flex-col gap-3">
            {NON_ELIGIBLE_ITEMS.map((item) => (
              <div key={item.title} className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <CircleX
                    className="size-4 shrink-0 text-primary"
                    strokeWidth={1.5}
                  />
                  <p className="text-base font-normal text-primary">
                    {item.title}
                  </p>
                </div>
                <p className="text-base leading-[1.5] font-normal text-placeholder">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Cara Mengajukan Retur (Langkah Praktis) */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h2 className="text-h3 font-medium text-primary">
              Cara Mengajukan Retur (Langkah Praktis)
            </h2>
            <div className="h-px w-full bg-divider" aria-hidden="true" />
          </div>

          <ol className="flex flex-col gap-3">
            {RETURN_STEPS.map((step) => (
              <li key={step.number} className="flex items-start gap-2">
                <span className="mt-[1px] flex size-[18px] shrink-0 items-center justify-center rounded-full bg-primary text-base leading-none font-normal text-primary-foreground">
                  {step.number}
                </span>
                <p className="flex-1 text-base leading-[1.5] font-normal text-primary">
                  {step.text}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <InfoPageActions whatsappMessage="Halo Admin Keysha Kebaya, saya ingin berkonsultasi mengenai syarat & pengajuan retur pesanan." />
    </div>
  );
}
