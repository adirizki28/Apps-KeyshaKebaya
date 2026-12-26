"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, MapPinCheck, Phone, User } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/storefront/Header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { Address, AddressLabel } from "@/types/database";

const AddressMapPicker = dynamic(
  () =>
    import("@/components/storefront/AddressMapPicker").then(
      (mod) => mod.AddressMapPicker
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-56 w-full items-center justify-center border border-border bg-muted text-base text-muted-foreground">
        Memuat peta...
      </div>
    ),
  }
);

const ADDRESS_LABELS: AddressLabel[] = ["Rumah", "Kantor", "Lainnya"];

interface NominatimAddress {
  state?: string;
  city?: string;
  town?: string;
  county?: string;
  regency?: string;
  city_district?: string;
  suburb?: string;
  municipality?: string;
  village?: string;
  hamlet?: string;
  neighbourhood?: string;
  postcode?: string;
  road?: string;
  house_number?: string;
}

function TambahAlamatForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");

  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [village, setVillage] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [fullAddress, setFullAddress] = useState("");
  const [label, setLabel] = useState<AddressLabel>("Rumah");

  const [showMap, setShowMap] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [isLocating, setIsLocating] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function checkAuthAndLoad() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        router.replace("/login?next=/checkout/alamat/tambah");
        return;
      }

      if (!editId) return;

      const { data, error } = await supabase
        .from("addresses")
        .select("*")
        .eq("id", editId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (!active || error || !data) return;

      const addr = data as Address;
      setRecipientName(addr.recipient_name ?? "");
      setPhone(addr.phone ?? "");
      setProvince(addr.province ?? "");
      setCity(addr.city ?? "");
      setDistrict(addr.district ?? "");
      setVillage(addr.village ?? "");
      setPostalCode(addr.postal_code ?? "");
      setFullAddress(addr.full_address ?? "");
      setLabel(addr.label ?? "Rumah");
      if (addr.latitude != null && addr.longitude != null) {
        setCoords({ lat: addr.latitude, lng: addr.longitude });
        setShowMap(true);
      }
    }

    void checkAuthAndLoad();
    return () => {
      active = false;
    };
  }, [editId, router]);

  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    setIsReverseGeocoding(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=id`,
        {
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Gagal mengambil detail lokasi");
      }

      const data = (await response.json()) as {
        display_name?: string;
        address?: NominatimAddress;
      };

      const addr = data.address ?? {};
      const nextProvince = addr.state ?? "";
      const nextCity = addr.city ?? addr.regency ?? addr.town ?? addr.county ?? "";
      const nextDistrict =
        addr.city_district ?? addr.municipality ?? addr.suburb ?? "";
      const nextVillage =
        addr.village ?? addr.hamlet ?? addr.neighbourhood ?? "";
      const nextPostcode = addr.postcode ?? "";
      const nextRoad = [addr.road, addr.house_number].filter(Boolean).join(" ");

      if (nextProvince) setProvince(nextProvince);
      if (nextCity) setCity(nextCity);
      if (nextDistrict) setDistrict(nextDistrict);
      if (nextVillage) setVillage(nextVillage);
      if (nextPostcode) setPostalCode(nextPostcode);
      if (nextRoad) {
        setFullAddress(nextRoad);
      } else if (data.display_name) {
        setFullAddress(data.display_name.split(",").slice(0, 2).join(", "));
      }
    } catch {
      toast.error("Tidak dapat mengambil detail alamat dari peta");
    } finally {
      setIsReverseGeocoding(false);
    }
  }, []);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Browser tidak mendukung fitur lokasi");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setCoords({ lat, lng });
        setShowMap(true);
        setIsLocating(false);
        void reverseGeocode(lat, lng);
      },
      () => {
        setIsLocating(false);
        // Fallback ke titik default Sukabumi jika izin ditolak, agar user tetap bisa geser pin
        setCoords({ lat: -6.9219, lng: 106.9277 });
        setShowMap(true);
        toast.error(
          "Izin lokasi ditolak. Silakan pilih titik lokasi secara manual di peta."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleMapChange = useCallback(
    (lat: number, lng: number) => {
      setCoords({ lat, lng });
      void reverseGeocode(lat, lng);
    },
    [reverseGeocode]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !recipientName.trim() ||
      !phone.trim() ||
      !province.trim() ||
      !city.trim() ||
      !postalCode.trim() ||
      !fullAddress.trim()
    ) {
      toast.error("Mohon lengkapi semua field alamat wajib.");
      return;
    }

    setIsSaving(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login?next=/checkout/alamat/tambah");
        return;
      }

      if (editId) {
        const { error } = await supabase
          .from("addresses")
          .update({
            recipient_name: recipientName.trim(),
            phone: phone.trim(),
            province: province.trim(),
            city: city.trim(),
            district: district.trim() || null,
            village: village.trim() || null,
            postal_code: postalCode.trim(),
            full_address: fullAddress.trim(),
            label,
            latitude: coords?.lat ?? null,
            longitude: coords?.lng ?? null,
          })
          .eq("id", editId)
          .eq("user_id", user.id);

        if (error) {
          toast.error(`Gagal memperbarui alamat: ${error.message}`);
          return;
        }

        toast.success("Alamat berhasil diperbarui");
        router.push("/checkout");
        return;
      }

      // Cek apakah ini alamat pertama user
      const { count } = await supabase
        .from("addresses")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      const isFirstAddress = (count ?? 0) === 0;

      const { error } = await supabase.from("addresses").insert({
        user_id: user.id,
        recipient_name: recipientName.trim(),
        phone: phone.trim(),
        province: province.trim(),
        city: city.trim(),
        district: district.trim() || null,
        village: village.trim() || null,
        postal_code: postalCode.trim(),
        full_address: fullAddress.trim(),
        label,
        latitude: coords?.lat ?? null,
        longitude: coords?.lng ?? null,
        is_default: isFirstAddress,
      });

      if (error) {
        toast.error(`Gagal menyimpan alamat: ${error.message}`);
        return;
      }

      toast.success("Alamat berhasil disimpan");
      router.push("/checkout");
    } catch {
      toast.error("Terjadi kesalahan saat menyimpan alamat.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-md bg-card text-foreground">
      <Header
        variant="subpage"
        title={editId ? "Ubah Alamat" : "Tambah Alamat"}
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-8 px-4 py-6">
        {/* Tombol Lokasi Saat Ini + Peta Interaktif */}
        <div className="flex flex-col gap-3">
          <button
            type="button"
            disabled={isLocating}
            onClick={handleUseCurrentLocation}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 border border-accent bg-card px-5 text-base font-normal text-accent transition-colors hover:bg-background disabled:opacity-60"
          >
            {isLocating || isReverseGeocoding ? (
              <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.5} />
            ) : (
              <MapPinCheck className="h-5 w-5" strokeWidth={1.5} />
            )}
            <span>
              {isLocating
                ? "Mencari lokasi..."
                : isReverseGeocoding
                  ? "Mengisi alamat dari peta..."
                  : "Gunakan Lokasi Saat Ini"}
            </span>
          </button>

          {showMap && coords ? (
            <AddressMapPicker
              latitude={coords.lat}
              longitude={coords.lng}
              onChange={handleMapChange}
            />
          ) : null}
        </div>

        {/* Informasi Penerima */}
        <section className="flex flex-col gap-4">
          <h2 className="text-h3 font-medium text-primary">
            Informasi Penerima
          </h2>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <Label
                htmlFor="recipient_name"
                className="text-base font-normal text-primary"
              >
                Nama Penerima
              </Label>
              <div className="relative flex items-center">
                <User
                  className="pointer-events-none absolute left-4 h-5 w-5 text-placeholder"
                  strokeWidth={1.5}
                />
                <Input
                  id="recipient_name"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Masukkan Nama Penerima"
                  required
                  className="h-11 rounded-none border-border bg-card pl-12 text-base text-foreground placeholder:text-placeholder"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="phone"
                className="text-base font-normal text-primary"
              >
                No. Hp Penerima
              </Label>
              <div className="relative flex items-center">
                <Phone
                  className="pointer-events-none absolute left-4 h-5 w-5 text-placeholder"
                  strokeWidth={1.5}
                />
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Masukkan No. Hp Penerima"
                  required
                  className="h-11 rounded-none border-border bg-card pl-12 text-base text-foreground placeholder:text-placeholder"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Detail Alamat */}
        <section className="flex flex-col gap-4">
          <h2 className="text-h3 font-medium text-primary">Detail Alamat</h2>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <Label
                htmlFor="province"
                className="text-base font-normal text-primary"
              >
                Provinsi
              </Label>
              <Input
                id="province"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                placeholder="Pilih atau masukkan Provinsi"
                required
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="city"
                className="text-base font-normal text-primary"
              >
                Kota
              </Label>
              <Input
                id="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Pilih atau masukkan Kota/Kabupaten"
                required
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="district"
                className="text-base font-normal text-primary"
              >
                Kecamatan
              </Label>
              <Input
                id="district"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Masukkan Kecamatan"
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="village"
                className="text-base font-normal text-primary"
              >
                Desa/Kelurahan
              </Label>
              <Input
                id="village"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="Masukkan Desa/Kelurahan"
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="postal_code"
                className="text-base font-normal text-primary"
              >
                Kode POS
              </Label>
              <Input
                id="postal_code"
                inputMode="numeric"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="Kode POS"
                required
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="full_address"
                className="text-base font-normal text-primary"
              >
                Nama Jalan/Patokan
              </Label>
              <Input
                id="full_address"
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="Masukkan Nama Jalan/Patokan Alamat"
                required
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
              />
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <span className="text-base font-normal text-placeholder">
                Tetapkan Sebagai
              </span>
              <div className="flex items-center gap-2">
                {ADDRESS_LABELS.map((item) => {
                  const isActive = label === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setLabel(item)}
                      className={cn(
                        "cursor-pointer px-2 py-1 text-base font-normal transition-colors",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "bg-background text-primary hover:bg-secondary"
                      )}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={isSaving}
          className="flex h-11 w-full cursor-pointer items-center justify-center bg-primary px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
        </button>
      </form>
    </div>
  );
}

export default function TambahAlamatPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-screen max-w-md bg-card text-foreground">
          <Header variant="subpage" title="Tambah Alamat" />
          <div className="p-4">
            <div className="h-11 w-full animate-pulse bg-muted" />
          </div>
        </div>
      }
    >
      <TambahAlamatForm />
    </Suspense>
  );
}
