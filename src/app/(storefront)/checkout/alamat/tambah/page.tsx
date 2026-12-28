"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, Loader2, Phone, Search, User } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/storefront/Header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { Address, AddressLabel } from "@/types/database";

const WILAYAH_API_BASE = "https://www.emsifa.com/api-wilayah-indonesia/api";
const ADDRESS_LABELS: AddressLabel[] = ["Rumah", "Kantor", "Lainnya"];

interface WilayahItem {
  id: string;
  name: string;
}

function normalizeWilayahName(raw: string): string {
  return raw.toLowerCase().trim().replace(/\s+/g, " ");
}

function stripWilayahPrefix(raw: string): string {
  return normalizeWilayahName(raw).replace(
    /^(kabupaten|kab\.?|kota|kecamatan|kec\.?|kelurahan|kel\.?|desa)\s+/i,
    ""
  );
}

function matchWilayahItem(
  items: WilayahItem[],
  targetName: string
): WilayahItem | undefined {
  const normalizedTarget = normalizeWilayahName(targetName);
  if (!normalizedTarget || items.length === 0) return undefined;

  // 1. Exact match (case-insensitive & trimmed)
  const exact = items.find(
    (item) => normalizeWilayahName(item.name) === normalizedTarget
  );
  if (exact) return exact;

  // 2. Flexible match ignoring prefixes like "KABUPATEN ", "KOTA ", "KEC. ", "DESA "
  const strippedTarget = stripWilayahPrefix(targetName);
  return items.find(
    (item) => stripWilayahPrefix(item.name) === strippedTarget
  );
}

function toTitleCase(input: string): string {
  return input
    .toLowerCase()
    .split(" ")
    .map((word) => {
      if (!word) return "";
      if (word === "dki" || word === "diy") return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function SelectWrapper({
  id,
  value,
  disabled,
  loading,
  placeholder,
  options,
  onChange,
}: {
  id: string;
  value: string;
  disabled?: boolean;
  loading?: boolean;
  placeholder: string;
  options: WilayahItem[];
  required?: boolean;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setSearch("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  useEffect(() => {
    if (open && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [open]);

  useEffect(() => {
    if (disabled) {
      setOpen(false);
      setSearch("");
    }
  }, [disabled]);

  const selectedOption = options.find((item) => item.id === value);
  const query = search.trim().toLowerCase();
  const filteredOptions = query
    ? options.filter((item) => item.name.toLowerCase().includes(query))
    : options;

  const isDisabled = Boolean(disabled || loading);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        id={id}
        type="button"
        disabled={isDisabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (isDisabled) return;
          setOpen((prev) => !prev);
          setSearch("");
        }}
        className={cn(
          "flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-none border bg-card px-4 text-left text-base outline-none transition-colors disabled:cursor-not-allowed disabled:bg-background disabled:text-placeholder",
          open ? "border-primary" : "border-border",
          selectedOption ? "text-foreground" : "text-placeholder"
        )}
      >
        <span className="truncate">
          {loading
            ? "Memuat..."
            : selectedOption
              ? toTitleCase(selectedOption.name)
              : placeholder}
        </span>
        {loading ? (
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin text-placeholder"
            strokeWidth={1.5}
          />
        ) : (
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-placeholder transition-transform duration-150",
              open && "rotate-180 text-primary"
            )}
            strokeWidth={1.5}
          />
        )}
      </button>

      {open ? (
        <div
          role="listbox"
          className="absolute right-0 left-0 z-50 mt-1 flex max-h-60 flex-col border border-border bg-card"
        >
          <div className="sticky top-0 flex items-center gap-2 border-b border-divider bg-card px-3 py-2">
            <Search
              className="h-3.5 w-3.5 shrink-0 text-placeholder"
              strokeWidth={1.5}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari..."
              className="w-full bg-transparent text-base text-foreground outline-none placeholder:text-placeholder"
            />
          </div>

          <div className="flex-1 overflow-y-auto">
            {filteredOptions.length === 0 ? (
              <p className="px-4 py-3 text-base text-placeholder">
                Wilayah tidak ditemukan
              </p>
            ) : (
              filteredOptions.map((item) => {
                const isSelected = item.id === value;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(item.id);
                      setOpen(false);
                      setSearch("");
                    }}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-left text-base transition-colors",
                      isSelected
                        ? "bg-background font-medium text-primary"
                        : "text-foreground hover:bg-background"
                    )}
                  >
                    <span className="truncate">{toTitleCase(item.name)}</span>
                    {isSelected ? (
                      <Check
                        className="h-4 w-4 shrink-0 text-primary"
                        strokeWidth={1.75}
                      />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function TambahAlamatForm({
  editId,
  safeNext,
}: {
  editId: string | null;
  safeNext: string;
}) {
  const router = useRouter();

  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");

  const [provinces, setProvinces] = useState<WilayahItem[]>([]);
  const [regencies, setRegencies] = useState<WilayahItem[]>([]);
  const [districts, setDistricts] = useState<WilayahItem[]>([]);
  const [villages, setVillages] = useState<WilayahItem[]>([]);

  const [provinceId, setProvinceId] = useState("");
  const [regencyId, setRegencyId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [villageId, setVillageId] = useState("");

  const [provinceName, setProvinceName] = useState("");
  const [cityName, setCityName] = useState("");
  const [districtName, setDistrictName] = useState("");
  const [villageName, setVillageName] = useState("");

  const [loadingProvinces, setLoadingProvinces] = useState(false);
  const [loadingRegencies, setLoadingRegencies] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);

  const [postalCode, setPostalCode] = useState("");
  const [fullAddress, setFullAddress] = useState("");
  const [label, setLabel] = useState<AddressLabel>("Rumah");
  const [isSaving, setIsSaving] = useState(false);

  const isInitializingRef = useRef(Boolean(editId));

  const resetForm = () => {
    setRecipientName("");
    setPhone("");
    setProvinceId("");
    setRegencyId("");
    setDistrictId("");
    setVillageId("");
    setProvinceName("");
    setCityName("");
    setDistrictName("");
    setVillageName("");
    setRegencies([]);
    setDistricts([]);
    setVillages([]);
    setPostalCode("");
    setFullAddress("");
    setLabel("Rumah");
  };

  // 1. Auth check + muat data alamat & pre-fill wilayah berjenjang saat mode edit
  useEffect(() => {
    let active = true;

    async function checkAuthAndLoad() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        router.replace(`/login?next=${encodeURIComponent(safeNext)}`);
        return;
      }

      if (!editId) {
        isInitializingRef.current = false;
        resetForm();
        return;
      }

      isInitializingRef.current = true;
      try {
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
        setProvinceName(addr.province ?? "");
        setCityName(addr.city ?? "");
        setDistrictName(addr.district ?? "");
        setVillageName(addr.village ?? "");
        setPostalCode(addr.postal_code ?? "");
        setFullAddress(addr.full_address ?? "");
        setLabel(addr.label ?? "Rumah");

        // Fetch berurutan: Provinsi -> Kota/Kab -> Kecamatan -> Desa/Kel
        setLoadingProvinces(true);
        const provRes = await fetch(`${WILAYAH_API_BASE}/provinces.json`);
        if (!provRes.ok) return;
        const provList = (await provRes.json()) as WilayahItem[];
        if (!active) return;
        setProvinces(provList);
        setLoadingProvinces(false);

        const matchedProv = matchWilayahItem(provList, addr.province ?? "");
        if (!matchedProv) return;
        setProvinceId(matchedProv.id);
        setProvinceName(toTitleCase(matchedProv.name));

        setLoadingRegencies(true);
        const regRes = await fetch(
          `${WILAYAH_API_BASE}/regencies/${matchedProv.id}.json`
        );
        if (!regRes.ok) return;
        const regList = (await regRes.json()) as WilayahItem[];
        if (!active) return;
        setRegencies(regList);
        setLoadingRegencies(false);

        const matchedReg = matchWilayahItem(regList, addr.city ?? "");
        if (!matchedReg) return;
        setRegencyId(matchedReg.id);
        setCityName(toTitleCase(matchedReg.name));

        setLoadingDistricts(true);
        const distRes = await fetch(
          `${WILAYAH_API_BASE}/districts/${matchedReg.id}.json`
        );
        if (!distRes.ok) return;
        const distList = (await distRes.json()) as WilayahItem[];
        if (!active) return;
        setDistricts(distList);
        setLoadingDistricts(false);

        const matchedDist = matchWilayahItem(distList, addr.district ?? "");
        if (!matchedDist) return;
        setDistrictId(matchedDist.id);
        setDistrictName(toTitleCase(matchedDist.name));

        setLoadingVillages(true);
        const vilRes = await fetch(
          `${WILAYAH_API_BASE}/villages/${matchedDist.id}.json`
        );
        if (!vilRes.ok) return;
        const vilList = (await vilRes.json()) as WilayahItem[];
        if (!active) return;
        setVillages(vilList);
        setLoadingVillages(false);

        const matchedVil = matchWilayahItem(vilList, addr.village ?? "");
        if (matchedVil) {
          setVillageId(matchedVil.id);
          setVillageName(toTitleCase(matchedVil.name));
        }
      } catch {
        if (active) toast.error("Gagal memuat data wilayah alamat.");
      } finally {
        if (active) {
          setLoadingProvinces(false);
          setLoadingRegencies(false);
          setLoadingDistricts(false);
          setLoadingVillages(false);
          isInitializingRef.current = false;
        }
      }
    }

    void checkAuthAndLoad();
    return () => {
      active = false;
      resetForm();
    };
  }, [editId, router, safeNext]);

  // 2. Fetch Provinsi saat mode tambah
  useEffect(() => {
    if (editId) return;
    let active = true;

    async function fetchProvinces() {
      setLoadingProvinces(true);
      try {
        const res = await fetch(`${WILAYAH_API_BASE}/provinces.json`);
        if (!res.ok) throw new Error("Gagal memuat provinsi");
        const data = (await res.json()) as WilayahItem[];
        if (active) setProvinces(data);
      } catch {
        if (active) toast.error("Gagal memuat daftar provinsi.");
      } finally {
        if (active) setLoadingProvinces(false);
      }
    }

    void fetchProvinces();
    return () => {
      active = false;
    };
  }, [editId]);

  // 3. Fetch Kota/Kabupaten saat Provinsi diubah manual oleh user
  useEffect(() => {
    if (isInitializingRef.current) return;
    if (!provinceId) {
      setRegencies([]);
      return;
    }

    let active = true;
    async function fetchRegencies() {
      setLoadingRegencies(true);
      try {
        const res = await fetch(
          `${WILAYAH_API_BASE}/regencies/${provinceId}.json`
        );
        if (!res.ok) throw new Error("Gagal memuat kota/kabupaten");
        const data = (await res.json()) as WilayahItem[];
        if (active) setRegencies(data);
      } catch {
        if (active) toast.error("Gagal memuat daftar kota/kabupaten.");
      } finally {
        if (active) setLoadingRegencies(false);
      }
    }

    void fetchRegencies();
    return () => {
      active = false;
    };
  }, [provinceId]);

  // 4. Fetch Kecamatan saat Kota diubah manual oleh user
  useEffect(() => {
    if (isInitializingRef.current) return;
    if (!regencyId) {
      setDistricts([]);
      return;
    }

    let active = true;
    async function fetchDistricts() {
      setLoadingDistricts(true);
      try {
        const res = await fetch(
          `${WILAYAH_API_BASE}/districts/${regencyId}.json`
        );
        if (!res.ok) throw new Error("Gagal memuat kecamatan");
        const data = (await res.json()) as WilayahItem[];
        if (active) setDistricts(data);
      } catch {
        if (active) toast.error("Gagal memuat daftar kecamatan.");
      } finally {
        if (active) setLoadingDistricts(false);
      }
    }

    void fetchDistricts();
    return () => {
      active = false;
    };
  }, [regencyId]);

  // 5. Fetch Desa/Kelurahan saat Kecamatan diubah manual oleh user
  useEffect(() => {
    if (isInitializingRef.current) return;
    if (!districtId) {
      setVillages([]);
      return;
    }

    let active = true;
    async function fetchVillages() {
      setLoadingVillages(true);
      try {
        const res = await fetch(
          `${WILAYAH_API_BASE}/villages/${districtId}.json`
        );
        if (!res.ok) throw new Error("Gagal memuat desa/kelurahan");
        const data = (await res.json()) as WilayahItem[];
        if (active) setVillages(data);
      } catch {
        if (active) toast.error("Gagal memuat daftar desa/kelurahan.");
      } finally {
        if (active) setLoadingVillages(false);
      }
    }

    void fetchVillages();
    return () => {
      active = false;
    };
  }, [districtId]);

  const handleProvinceChange = (nextId: string) => {
    setProvinceId(nextId);
    const found = provinces.find((p) => p.id === nextId);
    setProvinceName(found ? toTitleCase(found.name) : "");

    // Reset semua level di bawahnya
    setRegencyId("");
    setCityName("");
    setRegencies([]);
    setDistrictId("");
    setDistrictName("");
    setDistricts([]);
    setVillageId("");
    setVillageName("");
    setVillages([]);
  };

  const handleRegencyChange = (nextId: string) => {
    setRegencyId(nextId);
    const found = regencies.find((r) => r.id === nextId);
    setCityName(found ? toTitleCase(found.name) : "");

    // Reset kecamatan & desa
    setDistrictId("");
    setDistrictName("");
    setDistricts([]);
    setVillageId("");
    setVillageName("");
    setVillages([]);
  };

  const handleDistrictChange = (nextId: string) => {
    setDistrictId(nextId);
    const found = districts.find((d) => d.id === nextId);
    setDistrictName(found ? toTitleCase(found.name) : "");

    // Reset desa
    setVillageId("");
    setVillageName("");
    setVillages([]);
  };

  const handleVillageChange = (nextId: string) => {
    setVillageId(nextId);
    const found = villages.find((v) => v.id === nextId);
    setVillageName(found ? toTitleCase(found.name) : "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !recipientName.trim() ||
      !phone.trim() ||
      !provinceName.trim() ||
      !cityName.trim() ||
      !postalCode.trim() ||
      !fullAddress.trim()
    ) {
      toast.error("Mohon lengkapi semua field alamat wajib.");
      return;
    }

    const cleanPostalCode = postalCode.replace(/\D/g, "").trim();
    if (!/^\d{5}$/.test(cleanPostalCode)) {
      toast.error("Kode pos harus terdiri dari tepat 5 digit angka.");
      return;
    }

    setIsSaving(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace(`/login?next=${encodeURIComponent(safeNext)}`);
        return;
      }

      if (editId) {
        const { error } = await supabase
          .from("addresses")
          .update({
            recipient_name: recipientName.trim(),
            phone: phone.trim(),
            province: provinceName.trim(),
            city: cityName.trim(),
            district: districtName.trim() || null,
            village: villageName.trim() || null,
            postal_code: cleanPostalCode,
            full_address: fullAddress.trim(),
            label,
          })
          .eq("id", editId)
          .eq("user_id", user.id);

        if (error) {
          toast.error(`Gagal memperbarui alamat: ${error.message}`);
          return;
        }

        toast.success("Alamat berhasil diperbarui");
        resetForm();
        if (typeof window !== "undefined" && window.history.length > 1) {
          router.back();
        } else {
          router.replace(safeNext);
        }
        return;
      }

      const { count } = await supabase
        .from("addresses")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      const isFirstAddress = (count ?? 0) === 0;

      const { error } = await supabase.from("addresses").insert({
        user_id: user.id,
        recipient_name: recipientName.trim(),
        phone: phone.trim(),
        province: provinceName.trim(),
        city: cityName.trim(),
        district: districtName.trim() || null,
        village: villageName.trim() || null,
        postal_code: cleanPostalCode,
        full_address: fullAddress.trim(),
        label,
        latitude: null,
        longitude: null,
        is_default: isFirstAddress,
      });

      if (error) {
        toast.error(`Gagal menyimpan alamat: ${error.message}`);
        return;
      }

      toast.success("Alamat berhasil disimpan");
      resetForm();
      router.replace(safeNext);
    } catch {
      toast.error("Terjadi kesalahan saat menyimpan alamat.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-card text-foreground">
      <Header
        variant="subpage"
        title={editId ? "Edit Alamat" : "Tambah Alamat"}
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-6 px-4 py-6">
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

        {/* Detail Alamat (Cascading Wilayah Indonesia) */}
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
              <SelectWrapper
                id="province"
                value={provinceId}
                loading={loadingProvinces}
                placeholder="Pilih Provinsi"
                options={provinces}
                required
                onChange={handleProvinceChange}
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="regency"
                className="text-base font-normal text-primary"
              >
                Kota / Kabupaten
              </Label>
              <SelectWrapper
                id="regency"
                value={regencyId}
                disabled={!provinceId}
                loading={loadingRegencies}
                placeholder="Pilih Kota / Kabupaten"
                options={regencies}
                required
                onChange={handleRegencyChange}
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="district"
                className="text-base font-normal text-primary"
              >
                Kecamatan
              </Label>
              <SelectWrapper
                id="district"
                value={districtId}
                disabled={!regencyId}
                loading={loadingDistricts}
                placeholder="Pilih Kecamatan"
                options={districts}
                required
                onChange={handleDistrictChange}
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="village"
                className="text-base font-normal text-primary"
              >
                Desa / Kelurahan
              </Label>
              <SelectWrapper
                id="village"
                value={villageId}
                disabled={!districtId}
                loading={loadingVillages}
                placeholder="Pilih Desa / Kelurahan"
                options={villages}
                required
                onChange={handleVillageChange}
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="postal_code"
                className="text-base font-normal text-primary"
              >
                Kode Pos
              </Label>
              <Input
                id="postal_code"
                inputMode="numeric"
                value={postalCode}
                onChange={(e) =>
                  setPostalCode(e.target.value.replace(/\D/g, "").slice(0, 5))
                }
                placeholder="Masukkan 5 Digit Kode Pos"
                maxLength={5}
                pattern="\d{5}"
                required
                className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
              />
            </div>

            <div className="flex flex-col gap-1">
              <Label
                htmlFor="full_address"
                className="text-base font-normal text-primary"
              >
                Detail Alamat / Patokan Rumah
              </Label>
              <Textarea
                id="full_address"
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="Nama jalan, RT/RW, nomor rumah, atau patokan kurir"
                rows={3}
                required
                className="rounded-none border-border bg-card px-4 py-3 text-base text-foreground placeholder:text-placeholder"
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
                        "cursor-pointer px-3 py-1.5 text-base font-normal transition-colors",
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
          {isSaving ? "Menyimpan..." : "Simpan Alamat"}
        </button>
      </form>
    </div>
  );
}

function TambahAlamatFormWrapper() {
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode");
  const editId =
    mode === "new" ? null : (searchParams.get("id") ?? searchParams.get("edit"));
  const nextParam = searchParams.get("next") ?? "/checkout";
  const safeNext =
    nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/checkout";

  return (
    <TambahAlamatForm
      key={editId ? `edit-${editId}` : "new"}
      editId={editId}
      safeNext={safeNext}
    />
  );
}

export default function TambahAlamatPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-dvh max-w-md bg-card text-foreground">
          <Header variant="subpage" title="Tambah Alamat" />
          <div className="p-4">
            <div className="h-11 w-full animate-pulse bg-muted" />
          </div>
        </div>
      }
    >
      <TambahAlamatFormWrapper />
    </Suspense>
  );
}
