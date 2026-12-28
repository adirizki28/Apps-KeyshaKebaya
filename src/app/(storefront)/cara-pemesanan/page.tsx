import { Header } from "@/components/storefront/Header";
import { InfoPageActions } from "@/components/storefront/InfoPageActions";

const ORDER_STEPS = [
  {
    number: 1,
    title: "Pilih Kain & Motif",
    description:
      "Pilih motif brokat yang Anda suka. Setiap kain dijual per panel (potongan utuh 1,5 × 2,5 m—cukup untuk 1 kebaya/dress).",
  },
  {
    number: 2,
    title: "Isi Alamat & Pilih Kurir",
    description:
      "Masukkan alamat rumah Anda, atau masukkan alamat penjahit Anda langsung agar lebih praktis.",
  },
  {
    number: 3,
    title: "Bayar Secara Instan",
    description:
      "Pilih metode pembayaran (QRIS atau Virtual Account BCA, Mandiri, BNI, BRI, Permata) dan selesaikan pembayaran secara otomatis.",
  },
  {
    number: 4,
    title: "Kain Dikirim & Cek Resi",
    description:
      "Pesanan segera disiapkan dan dijemput kurir. Pantau nomor resi serta status pengiriman langsung dari menu Riwayat Pesanan.",
  },
] as const;

const SIZE_SPECS = [
  { label: "Lebar", value: "1,5 Meter" },
  { label: "Panjang", value: "2,5 Meter" },
  { label: "Berat 1 panel", value: "500 gr" },
] as const;

const USAGE_ITEMS = [
  "1 Kebaya Panjang/Tunik",
  "1 Dress / Gamis Standar",
  "1 Setelan Kebaya Kutu Baru + Rok",
] as const;

export default function CaraPemesananPage() {
  return (
    <div className="mx-auto min-h-[100dvh] max-w-md bg-card pb-[calc(5.25rem+env(safe-area-inset-bottom))] text-foreground">
      <Header variant="subpage" title="Cara Pemesanan" backHref="/akun" />

      <div className="flex flex-col gap-6 px-4 py-6">
        {/* 4 Langkah Mudah Belanja */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h2 className="text-h3 font-medium text-primary">
              4 Langkah Mudah Belanja
            </h2>
            <div className="h-px w-full bg-divider" aria-hidden="true" />
          </div>

          <ol className="flex flex-col">
            {ORDER_STEPS.map((step, index) => {
              const isLast = index === ORDER_STEPS.length - 1;
              return (
                <li key={step.number} className="flex items-stretch gap-2.5">
                  {/* Timeline Column */}
                  <div className="flex w-[18px] shrink-0 flex-col items-center">
                    <span className="mt-[2px] flex size-[18px] shrink-0 items-center justify-center rounded-full bg-accent text-base leading-none font-normal text-primary-foreground">
                      {step.number}
                    </span>
                    {!isLast ? (
                      <span
                        aria-hidden="true"
                        className="my-1 w-0 flex-1 border-l border-dashed border-accent/70"
                      />
                    ) : null}
                  </div>

                  {/* Text Column */}
                  <div
                    className={
                      isLast
                        ? "flex min-w-0 flex-1 flex-col gap-1"
                        : "flex min-w-0 flex-1 flex-col gap-1 pb-7"
                    }
                  >
                    <p className="text-base font-normal text-primary">
                      {step.title}
                    </p>
                    <p className="text-base leading-[1.5] font-normal text-placeholder">
                      {step.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Panduan Ukuran & Pemakaian */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h2 className="text-h3 font-medium text-primary">
              Panduan Ukuran &amp; Pemakaian
            </h2>
            <div className="h-px w-full bg-divider" aria-hidden="true" />
          </div>

          {/* Ukuran */}
          <div className="flex flex-col gap-2">
            <p className="text-base font-normal text-primary">Ukuran</p>
            <div className="flex flex-col">
              {SIZE_SPECS.map((spec) => (
                <div
                  key={spec.label}
                  className="flex items-center justify-between border-b border-dashed border-divider py-2 text-base font-normal"
                >
                  <span className="text-placeholder">{spec.label}</span>
                  <span className="text-primary">{spec.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Cukup Untuk */}
          <div className="flex flex-col gap-2">
            <p className="text-base font-normal text-primary">Cukup Untuk</p>
            <div className="flex flex-col">
              {USAGE_ITEMS.map((item) => (
                <p
                  key={item}
                  className="border-b border-dashed border-divider py-2 text-base font-normal text-placeholder"
                >
                  {item}
                </p>
              ))}
            </div>
          </div>
        </section>
      </div>

      <InfoPageActions whatsappMessage="Halo Admin Keysha Kebaya, saya ingin bertanya tentang cara pemesanan kain kebaya." />
    </div>
  );
}
