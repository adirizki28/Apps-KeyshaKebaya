"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  ChevronDown,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn, generateSku } from "@/lib/utils";
import type { Product } from "@/types/database";

const DEFAULT_CATEGORIES = ["Semi Francis", "Tile", "Chantilly"];
const SIZE_OPTIONS = ["1 Panel (1,5×2,5m)", "2 Panel (3×2,5m)"];

type DescriptionTemplateKey = "semi-prancis" | "tile-chantilly" | "polos";

const DESCRIPTION_TEMPLATES: Array<{
  key: DescriptionTemplateKey;
  label: string;
  defaultTitle: string;
  body: string;
}> = [
  {
    key: "semi-prancis",
    label: "Template Semi Prancis",
    defaultTitle: "Kain Brokat Semi Prancis Katun Dove",
    body: [
      "Brokat semi Prancis bahan katun dove, tampilan doff elegan tidak mengkilap, motif bunga timbul, lembut, adem dan tidak gatal. Cocok untuk kebaya, wisuda, lamaran, bridesmaid, dress dan tunik.",
      "",
      "- Bahan: Katun dove premium",
      "- Karakter: Lembut, jatuh, adem, tidak kaku",
      "- 1 potong cukup untuk 1 kebaya / atasan dress",
      "- Disarankan pakai furing",
      "",
      "Warna bisa sedikit beda karena cahaya HP.",
    ].join("\n"),
  },
  {
    key: "tile-chantilly",
    label: "Template Tile / Chantilly",
    defaultTitle: "Kain Tile / Chantilly Premium",
    body: [
      "Kain tile/chantilly halus dengan motif elegan, ringan, jatuh, dan nyaman dipakai. Cocok untuk kebaya modern, outer, veil, dress, maupun aksen busana pesta.",
      "",
      "- Bahan: Tile / Chantilly lembut",
      "- Karakter: Ringan, tidak kaku, tidak gatal",
      "- 1 potong cukup untuk 1 kebaya / atasan dress",
      "- Disarankan pakai furing",
      "",
      "Warna bisa sedikit beda karena cahaya HP.",
    ].join("\n"),
  },
  {
    key: "polos",
    label: "Template Polos",
    defaultTitle: "Kain Polos Premium",
    body: [
      "Kain polos berkualitas dengan tekstur halus, jatuh elegan, dan adem dipakai seharian. Cocok untuk bawahan kebaya, furing, dress, gamis, maupun kombinasi brukat.",
      "",
      "- Bahan: [Isi jenis bahan]",
      "- Karakter: Lembut, jatuh, nyaman di kulit",
      "- 1 potong cukup untuk 1 setelan / furing kebaya",
      "",
      "Warna bisa sedikit beda karena cahaya HP.",
    ].join("\n"),
  },
];

function CustomDropdown({
  id,
  value,
  placeholder,
  options,
  onChange,
  onAddOption,
  addLabel,
  addPlaceholder,
}: {
  id: string;
  value: string;
  placeholder: string;
  options: string[];
  onChange: (next: string) => void;
  onAddOption?: (newName: string) => Promise<string | null>;
  addLabel?: string;
  addPlaceholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [addingMode, setAddingMode] = useState(false);
  const [newName, setNewName] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
        setAddingMode(false);
        setNewName("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  useEffect(() => {
    if (addingMode && inputRef.current) {
      inputRef.current.focus();
    }
  }, [addingMode]);

  const handleSaveNew = async () => {
    if (!onAddOption) return;
    const trimmed = newName.trim();
    if (!trimmed) {
      toast.error("Nama kategori wajib diisi.");
      return;
    }

    setIsAdding(true);
    try {
      const createdName = await onAddOption(trimmed);
      if (createdName) {
        onChange(createdName);
        setNewName("");
        setAddingMode(false);
        setOpen(false);
      }
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div ref={ref} className="relative w-full">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((prev) => !prev);
          if (open) {
            setAddingMode(false);
            setNewName("");
          }
        }}
        className={cn(
          "flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-none border bg-card px-4 text-left text-base outline-none transition-colors",
          open ? "border-primary" : "border-border",
          value ? "text-foreground" : "text-placeholder"
        )}
      >
        <span className="truncate">{value || placeholder}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-placeholder transition-transform duration-150",
            open && "rotate-180 text-primary"
          )}
          strokeWidth={1.5}
        />
      </button>

      {open ? (
        <div
          role="listbox"
          className="absolute right-0 left-0 z-40 mt-1 flex max-h-72 flex-col border border-border bg-card"
        >
          <div className="flex-1 overflow-y-auto">
            {options.map((opt) => {
              const isSelected = opt === value;
              return (
                <button
                  key={opt}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt);
                    setOpen(false);
                    setAddingMode(false);
                    setNewName("");
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-left text-base transition-colors",
                    isSelected
                      ? "bg-background font-medium text-primary"
                      : "text-foreground hover:bg-background"
                  )}
                >
                  <span className="truncate">{opt}</span>
                  {isSelected ? (
                    <Check
                      className="h-4 w-4 shrink-0 text-primary"
                      strokeWidth={1.75}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {onAddOption ? (
            <div className="shrink-0 border-t border-divider bg-background p-2.5">
              {addingMode ? (
                <div className="flex flex-col gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleSaveNew();
                      } else if (e.key === "Escape") {
                        setAddingMode(false);
                        setNewName("");
                      }
                    }}
                    placeholder={addPlaceholder ?? "Mis. Organza, Satin Silk"}
                    className="h-9 w-full rounded-none border border-border bg-card px-3 text-base text-foreground outline-none placeholder:text-placeholder focus:border-primary"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isAdding}
                      onClick={() => {
                        setAddingMode(false);
                        setNewName("");
                      }}
                      className="flex h-8 cursor-pointer items-center justify-center border border-border bg-card text-caption text-primary transition-colors hover:bg-secondary disabled:opacity-60"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={isAdding}
                      onClick={() => void handleSaveNew()}
                      className="flex h-8 cursor-pointer items-center justify-center gap-1 bg-primary text-caption text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
                    >
                      {isAdding ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : null}
                      <span>{isAdding ? "Menyimpan..." : "Simpan"}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingMode(true)}
                  className="flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 border border-accent bg-card px-3 text-caption font-medium text-primary transition-colors hover:bg-secondary"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{addLabel ?? "Tambah Kategori Baru"}</span>
                </button>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function AdminProductFormClient({
  categories,
  initialProduct,
}: {
  categories: string[];
  initialProduct?: Product;
}) {
  const router = useRouter();
  const isEditMode = Boolean(initialProduct);

  const [dynamicCategories, setDynamicCategories] = useState<string[]>(
    categories.length > 0 ? categories : DEFAULT_CATEGORIES
  );

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const res = await fetch("/api/admin/categories", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as {
          categories?: Array<{ name: string }>;
        };
        if (active && Array.isArray(json.categories) && json.categories.length > 0) {
          setDynamicCategories(json.categories.map((c) => c.name));
        }
      } catch {
        // Fallback ke daftar categories awal / default
      }
    }
    void loadCategories();
    return () => {
      active = false;
    };
  }, []);

  const mergedCategories = useMemo(() => {
    const base =
      dynamicCategories.length > 0 ? dynamicCategories : DEFAULT_CATEGORIES;
    if (initialProduct?.category && !base.includes(initialProduct.category)) {
      return [...base, initialProduct.category];
    }
    return base;
  }, [dynamicCategories, initialProduct?.category]);

  const handleAddCategory = async (name: string): Promise<string | null> => {
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      const data = (await res.json()) as {
        category?: { name: string };
        error?: string;
      };

      if (!res.ok || !data.category) {
        toast.error(data.error ?? "Gagal menambahkan kategori baru.");
        return null;
      }

      const createdName = data.category.name;
      setDynamicCategories((prev) =>
        prev.includes(createdName)
          ? prev
          : [...prev, createdName].sort((a, b) => a.localeCompare(b))
      );
      toast.success(`Kategori "${createdName}" berhasil ditambahkan.`);
      return createdName;
    } catch {
      toast.error("Tidak dapat terhubung ke server.");
      return null;
    }
  };

  const initialSize = initialProduct?.sizes?.[0] || SIZE_OPTIONS[0];
  const mergedSizes = SIZE_OPTIONS.includes(initialSize)
    ? SIZE_OPTIONS
    : [...SIZE_OPTIONS, initialSize];

  const mainFileRef = useRef<HTMLInputElement | null>(null);
  const detailFileRef = useRef<HTMLInputElement | null>(null);

  const [mainImage, setMainImage] = useState<string | null>(
    initialProduct?.images?.[0] ?? null
  );
  const [detailImages, setDetailImages] = useState<string[]>(
    initialProduct?.images?.slice(1, 4) ?? []
  );
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingDetail, setUploadingDetail] = useState(false);

  const [category, setCategory] = useState(initialProduct?.category ?? "");
  const [color, setColor] = useState(initialProduct?.color ?? "");
  const [motifCode, setMotifCode] = useState(initialProduct?.motif_code ?? "");
  const [size, setSize] = useState(initialSize);
  const [price, setPrice] = useState(
    initialProduct ? String(initialProduct.price) : ""
  );
  const [weightGrams, setWeightGrams] = useState(
    initialProduct ? String(initialProduct.weight_grams) : "350"
  );
  const [stock, setStock] = useState(
    initialProduct ? String(initialProduct.stock) : ""
  );
  const [description, setDescription] = useState(
    initialProduct?.description ?? ""
  );
  const [isActive, setIsActive] = useState(initialProduct?.is_active ?? true);

  const [isSaving, setIsSaving] = useState(false);
  const [markOutOpen, setMarkOutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isMutatingAction, setIsMutatingAction] = useState(false);

  const autoSku = useMemo(() => {
    if (!category.trim() || !color.trim() || !motifCode.trim()) return "";
    return generateSku(category, color, motifCode);
  }, [category, color, motifCode]);

  const autoName = useMemo(() => {
    if (!category.trim() && !color.trim() && !motifCode.trim()) return "";
    return [category.trim(), color.trim(), motifCode.trim()]
      .filter(Boolean)
      .join(" - ");
  }, [category, color, motifCode]);

  const handleApplyDescriptionTemplate = (
    template: (typeof DESCRIPTION_TEMPLATES)[number]
  ) => {
    if (description.trim().length > 0) {
      const confirmed = window.confirm(
        "Deskripsi produk sudah berisi teks. Yakin ingin menimpa dengan template ini?"
      );
      if (!confirmed) return;
    }

    const title = autoName.trim().replace(/\*/g, "") || template.defaultTitle;
    setDescription(`${title}\n\n${template.body}`);
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/admin/products/upload", {
      method: "POST",
      body: formData,
    });

    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      toast.error(data.error ?? "Gagal mengunggah foto.");
      return null;
    }
    return data.url;
  };

  const handleMainFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMain(true);
    try {
      const url = await uploadImage(file);
      if (url) setMainImage(url);
    } finally {
      setUploadingMain(false);
      e.target.value = "";
    }
  };

  const handleDetailFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, 3 - detailImages.length);
    const toUpload = files.slice(0, remainingSlots);
    if (toUpload.length === 0) return;

    setUploadingDetail(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of toUpload) {
        const url = await uploadImage(file);
        if (url) uploadedUrls.push(url);
      }
      if (uploadedUrls.length > 0) {
        setDetailImages((prev) => [...prev, ...uploadedUrls].slice(0, 3));
      }
    } finally {
      setUploadingDetail(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!category.trim() || !color.trim() || !motifCode.trim()) {
      toast.error("Kategori, Warna, dan Kode Motif wajib diisi.");
      return;
    }

    const numericPrice = Number(price.replace(/\D/g, ""));
    if (!numericPrice || numericPrice <= 0) {
      toast.error("Harga produk wajib diisi.");
      return;
    }

    const images = [mainImage, ...detailImages].filter(
      (u): u is string => Boolean(u)
    );

    const payload = {
      category: category.trim(),
      color: color.trim(),
      motif_code: motifCode.trim(),
      sku: autoSku,
      name: autoName,
      size,
      price: numericPrice,
      weight_grams: Number(weightGrams.replace(/\D/g, "")) || 350,
      stock: Number(stock.replace(/\D/g, "")) || 0,
      description: description.trim(),
      images,
      is_active: isActive,
    };

    setIsSaving(true);
    try {
      const url = isEditMode
        ? `/api/admin/products/${initialProduct!.id}`
        : "/api/admin/products";
      const res = await fetch(url, {
        method: isEditMode ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Gagal menyimpan produk.");
        return;
      }

      toast.success(
        isEditMode
          ? "Perubahan produk berhasil disimpan!"
          : "Produk berhasil ditambahkan!"
      );
      router.replace("/admin/produk");
      router.refresh();
    } catch {
      toast.error("Tidak dapat terhubung ke server.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleMarkOutOfStock = async () => {
    if (!initialProduct) return;
    setIsMutatingAction(true);
    try {
      const res = await fetch(`/api/admin/products/${initialProduct.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: 0 }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Gagal menandai stok habis.");
        return;
      }

      setStock("0");
      setMarkOutOpen(false);
      toast.success("Stok produk berhasil ditandai habis (0 Panel).");
      router.refresh();
    } catch {
      toast.error("Tidak dapat terhubung ke server.");
    } finally {
      setIsMutatingAction(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!initialProduct) return;
    setIsMutatingAction(true);
    try {
      const res = await fetch(`/api/admin/products/${initialProduct.id}`, {
        method: "DELETE",
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Gagal menghapus produk.");
        setDeleteOpen(false);
        return;
      }

      toast.success("Produk berhasil dihapus.");
      router.replace("/admin/produk");
      router.refresh();
    } catch {
      toast.error("Tidak dapat terhubung ke server.");
    } finally {
      setIsMutatingAction(false);
    }
  };

  return (
    <div className="flex flex-col">
      <AdminPageHeader
        title={isEditMode ? "Edit Produk" : "Tambah Produk"}
        showBack
        backHref="/admin/produk"
      />

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-5 px-4 py-5 pb-28"
      >
        {/* Foto Utama */}
        <section className="flex flex-col gap-3">
          <Label className="text-caption font-normal text-accent">
            Foto Utama yang ditampilkan
          </Label>

          <div className="flex flex-col items-center gap-3">
            <div className="relative flex aspect-4/5 w-48 items-center justify-center overflow-hidden bg-muted">
              {mainImage ? (
                <>
                  <img
                    src={mainImage}
                    alt="Preview foto utama"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setMainImage(null)}
                    aria-label="Hapus foto utama"
                    className="absolute top-1.5 right-1.5 flex size-6 cursor-pointer items-center justify-center bg-card text-primary"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                </>
              ) : (
                <Camera
                  className="h-7 w-7 text-primary-foreground"
                  strokeWidth={1.5}
                />
              )}
            </div>

            <input
              ref={mainFileRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleMainFileChange(e)}
              className="hidden"
            />

            <button
              type="button"
              disabled={uploadingMain}
              onClick={() => mainFileRef.current?.click()}
              className="flex h-10 cursor-pointer items-center justify-center gap-2 bg-accent px-5 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {uploadingMain ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" strokeWidth={1.75} />
              )}
              <span>
                {uploadingMain ? "Mengunggah..." : "Upload Foto Produk"}
              </span>
            </button>
          </div>
        </section>

        {/* Detail Bahan (maks 3 slot) */}
        <section className="flex flex-col gap-2 border-b border-divider pb-5">
          <Label className="text-caption font-normal text-accent">
            Detail Bahan
          </Label>

          <input
            ref={detailFileRef}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => void handleDetailFileChange(e)}
            className="hidden"
          />

          <div className="flex items-center gap-3">
            {Array.from({ length: 3 }).map((_, idx) => {
              const url = detailImages[idx];
              return (
                <div
                  key={idx}
                  className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden bg-muted"
                >
                  {url ? (
                    <>
                      <img
                        src={url}
                        alt={`Detail bahan ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDetailImages((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        aria-label={`Hapus detail bahan ${idx + 1}`}
                        className="absolute top-1 right-1 flex size-5 cursor-pointer items-center justify-center bg-card text-primary"
                      >
                        <X className="h-3 w-3" strokeWidth={2} />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={uploadingDetail}
                      onClick={() => detailFileRef.current?.click()}
                      aria-label="Upload foto detail bahan"
                      className="flex h-full w-full cursor-pointer items-center justify-center text-primary-foreground transition-opacity hover:opacity-80 disabled:opacity-50"
                    >
                      {uploadingDetail && idx === detailImages.length ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <Camera className="h-5 w-5" strokeWidth={1.5} />
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Kategori (Custom Dropdown) */}
        <div className="flex flex-col gap-1">
          <Label
            htmlFor="category"
            className="text-caption font-normal text-accent"
          >
            Kategori
          </Label>
          <CustomDropdown
            id="category"
            value={category}
            placeholder="Pilih Kategori"
            options={mergedCategories}
            onChange={setCategory}
            onAddOption={handleAddCategory}
            addLabel="Tambah Kategori Baru"
            addPlaceholder="Mis. Organza, Satin Silk"
          />
        </div>

        {/* Warna */}
        <div className="flex flex-col gap-1">
          <Label
            htmlFor="color"
            className="text-caption font-normal text-accent"
          >
            Warna
          </Label>
          <Input
            id="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            placeholder="Masukkan Warna"
            required
            className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground placeholder:text-placeholder"
          />
        </div>

        {/* Kode Motif */}
        <div className="flex flex-col gap-1">
          <Label
            htmlFor="motif_code"
            className="text-caption font-normal text-accent"
          >
            Kode Motif
          </Label>
          <Input
            id="motif_code"
            value={motifCode}
            onChange={(e) => setMotifCode(e.target.value.toUpperCase())}
            placeholder="Masukkan Kode Motif (mis. SF-02)"
            required
            className="h-11 rounded-none border-border bg-card px-4 text-base text-foreground uppercase placeholder:text-placeholder"
          />
        </div>

        {/* Kode SKU Otomatis */}
        <div className="flex items-center justify-between py-1 text-base">
          <span className="text-muted-foreground">Kode SKU/Kode Barang</span>
          <span
            className={
              autoSku
                ? "font-mono font-medium text-primary"
                : "text-placeholder"
            }
          >
            {autoSku || "Belum Tersedia"}
          </span>
        </div>

        {/* Nama Produk Otomatis */}
        <div className="flex flex-col gap-1">
          <Label className="text-caption font-normal text-accent">
            Nama Produk (Otomatis Terisi)
          </Label>
          <div className="flex h-11 items-center border border-border bg-background px-4 text-base text-muted-foreground">
            {autoName || "Kategori - Warna - Kode Motif"}
          </div>
        </div>

        {/* Ukuran (Custom Dropdown) */}
        <div className="flex flex-col gap-1">
          <Label
            htmlFor="size"
            className="text-caption font-normal text-accent"
          >
            Ukuran
          </Label>
          <CustomDropdown
            id="size"
            value={size}
            placeholder="Pilih Ukuran"
            options={mergedSizes}
            onChange={setSize}
          />
        </div>

        {/* Harga */}
        <div className="flex flex-col gap-1">
          <Label
            htmlFor="price"
            className="text-caption font-normal text-accent"
          >
            Harga
          </Label>
          <div className="flex h-11 items-center border border-border bg-card">
            <span className="flex h-full items-center border-r border-border px-3 text-base text-muted-foreground">
              Rp.
            </span>
            <input
              id="price"
              type="text"
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))}
              placeholder="Masukkan Harga"
              required
              className="h-full flex-1 bg-transparent px-3 text-base text-foreground outline-none placeholder:text-placeholder"
            />
          </div>
        </div>

        {/* Berat Per-Panel */}
        <div className="flex flex-col gap-1">
          <Label
            htmlFor="weight"
            className="text-caption font-normal text-accent"
          >
            Berat Per-Panel
          </Label>
          <div className="flex h-11 items-center border border-border bg-card">
            <input
              id="weight"
              type="text"
              inputMode="numeric"
              value={weightGrams}
              onChange={(e) =>
                setWeightGrams(e.target.value.replace(/\D/g, ""))
              }
              placeholder="Masukkan Berat Barang"
              className="h-full flex-1 bg-transparent px-3 text-base text-foreground outline-none placeholder:text-placeholder"
            />
            <span className="flex h-full items-center border-l border-border px-3 text-base text-muted-foreground">
              gram
            </span>
          </div>
        </div>

        {/* Stok */}
        <div className="flex flex-col gap-1">
          <Label
            htmlFor="stock"
            className="text-caption font-normal text-accent"
          >
            Stok
          </Label>
          <div className="flex h-11 items-center border border-border bg-card">
            <input
              id="stock"
              type="text"
              inputMode="numeric"
              value={stock}
              onChange={(e) => setStock(e.target.value.replace(/\D/g, ""))}
              placeholder="Masukkan Jumlah Stok"
              required
              className="h-full flex-1 bg-transparent px-3 text-base text-foreground outline-none placeholder:text-placeholder"
            />
            <span className="flex h-full items-center border-l border-border px-3 text-base text-muted-foreground">
              Panel
            </span>
          </div>
        </div>

        {/* Deskripsi Singkat */}
        <div className="flex flex-col gap-2">
          <Label
            htmlFor="description"
            className="text-caption font-normal text-accent"
          >
            Deskripsi Singkat Produk
          </Label>

          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap gap-1.5">
              {DESCRIPTION_TEMPLATES.map((template) => (
                <button
                  key={template.key}
                  type="button"
                  onClick={() => handleApplyDescriptionTemplate(template)}
                  className="cursor-pointer rounded-none border border-border bg-background px-2.5 py-1.5 text-caption font-normal text-primary transition-colors hover:border-accent hover:bg-secondary"
                >
                  {template.label}
                </button>
              ))}
            </div>
            <p className="text-caption leading-relaxed text-muted-foreground">
              Tips: Klik template di atas atau gunakan format &apos;- Label: Nilai&apos; agar otomatis masuk ke tabel Detail &amp; Spesifikasi Kain.
            </p>
          </div>

          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Masukkan Deskripsi Singkat Produk"
            rows={8}
            className="rounded-none border-border bg-card px-4 py-3 text-base text-foreground placeholder:text-placeholder"
          />
        </div>

        {/* Aksi Cepat Edit Mode */}
        {isEditMode ? (
          <section className="grid grid-cols-2 gap-2.5 border-t border-divider pt-5">
            <button
              type="button"
              onClick={() => setMarkOutOpen(true)}
              className="flex h-10 cursor-pointer items-center justify-center border border-border bg-background px-3 text-base font-normal text-primary transition-colors hover:bg-secondary"
            >
              Tandai Habis
            </button>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="flex h-10 cursor-pointer items-center justify-center gap-1.5 border border-destructive/30 bg-status-action-bg px-3 text-base font-normal text-status-action-text transition-opacity hover:opacity-85"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
              <span>Hapus Produk</span>
            </button>
          </section>
        ) : null}

        {/* Sticky Bottom Action Bar */}
        <div className="fixed right-0 bottom-0 left-0 z-30 flex justify-center">
          <div className="flex w-full max-w-md items-center justify-between gap-4 border-t border-divider bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => setIsActive((prev) => !prev)}
              className="flex cursor-pointer items-center gap-2.5 text-caption text-accent"
            >
              <span>Tampilan Produk</span>
              <span
                className={cn(
                  "relative inline-flex h-5 w-9 shrink-0 items-center transition-colors",
                  isActive ? "bg-accent" : "bg-divider"
                )}
              >
                <span
                  className={cn(
                    "inline-block size-3.5 bg-card transition-transform",
                    isActive ? "translate-x-4.5" : "translate-x-1"
                  )}
                />
              </span>
            </button>

            <button
              type="submit"
              disabled={isSaving || uploadingMain || uploadingDetail}
              className="flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 bg-primary px-6 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>
                {isSaving
                  ? "Menyimpan..."
                  : isEditMode
                    ? "Simpan Perubahan"
                    : "Tambah Produk"}
              </span>
            </button>
          </div>
        </div>
      </form>

      {/* Dialog Konfirmasi Tandai Habis */}
      <Dialog open={markOutOpen} onOpenChange={setMarkOutOpen}>
        <DialogContent className="max-w-sm rounded-none border-border bg-card p-5 text-foreground">
          <DialogHeader>
            <DialogTitle className="font-serif text-h1 font-normal text-foreground">
              Tandai Stok Habis?
            </DialogTitle>
          </DialogHeader>
          <p className="text-base text-muted-foreground">
            Stok produk ini akan langsung diubah menjadi <strong>0 Panel</strong>.
          </p>
          <div className="grid grid-cols-2 gap-2 pt-3">
            <button
              type="button"
              disabled={isMutatingAction}
              onClick={() => setMarkOutOpen(false)}
              className="flex h-10 cursor-pointer items-center justify-center border border-border bg-card text-base text-primary"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={isMutatingAction}
              onClick={() => void handleMarkOutOfStock()}
              className="flex h-10 cursor-pointer items-center justify-center bg-primary text-base text-primary-foreground disabled:opacity-60"
            >
              {isMutatingAction ? "Memproses..." : "Ya, Tandai Habis"}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Hapus Produk */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm rounded-none border-border bg-card p-5 text-foreground">
          <DialogHeader>
            <DialogTitle className="font-serif text-h1 font-normal text-foreground">
              Hapus Produk?
            </DialogTitle>
          </DialogHeader>
          <p className="text-base text-muted-foreground">
            Tindakan ini akan menghapus produk secara permanen dari katalog.
          </p>
          <div className="grid grid-cols-2 gap-2 pt-3">
            <button
              type="button"
              disabled={isMutatingAction}
              onClick={() => setDeleteOpen(false)}
              className="flex h-10 cursor-pointer items-center justify-center border border-border bg-card text-base text-primary"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={isMutatingAction}
              onClick={() => void handleDeleteProduct()}
              className="flex h-10 cursor-pointer items-center justify-center bg-destructive text-base text-destructive-foreground disabled:opacity-60"
            >
              {isMutatingAction ? "Menghapus..." : "Ya, Hapus"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
