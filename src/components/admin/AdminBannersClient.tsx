"use client";

import { useMemo, useState } from "react";
import { Filter, ImageOff, Pencil, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { BannerFormSheet } from "@/components/admin/BannerFormSheet";
import { BannerToggleSwitch } from "@/components/admin/BannerToggleSwitch";
import { cn } from "@/lib/utils";
import type { Banner } from "@/types/database";

type BannerTab = "all" | "active" | "archived";
type BannerSort = "order" | "newest" | "oldest";

const TABS: Array<{ key: BannerTab; label: string }> = [
  { key: "all", label: "Semua" },
  { key: "active", label: "Aktif" },
  { key: "archived", label: "Arsip" },
];

function formatUploadDate(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "-";
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

export function AdminBannersClient({
  initialBanners,
}: {
  initialBanners: Banner[];
}) {
  const [banners, setBanners] = useState<Banner[]>(initialBanners);
  const [activeTab, setActiveTab] = useState<BannerTab>("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<BannerSort>("order");
  const [showSort, setShowSort] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<"create" | "edit">("create");
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);

  const activeCount = useMemo(
    () => banners.filter((item) => item.is_active).length,
    [banners]
  );

  const archivedCount = useMemo(
    () => banners.filter((item) => !item.is_active).length,
    [banners]
  );

  const filteredBanners = useMemo(() => {
    const query = search.trim().toLowerCase();

    const list = banners.filter((banner) => {
      if (activeTab === "active" && !banner.is_active) return false;
      if (activeTab === "archived" && banner.is_active) return false;

      if (!query) return true;
      const title = (banner.alt_text ?? "").toLowerCase();
      return title.includes(query);
    });

    const sorted = [...list];
    if (sortBy === "newest") {
      sorted.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    } else if (sortBy === "oldest") {
      sorted.sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    } else {
      sorted.sort((a, b) => {
        if (a.sort_order !== b.sort_order) {
          return a.sort_order - b.sort_order;
        }
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
    }

    return sorted;
  }, [banners, activeTab, search, sortBy]);

  const openCreateSheet = () => {
    setSheetMode("create");
    setEditingBanner(null);
    setSheetOpen(true);
  };

  const openEditSheet = (banner: Banner) => {
    setSheetMode("edit");
    setEditingBanner(banner);
    setSheetOpen(true);
  };

  const handleSaved = (savedBanner: Banner, mode: "create" | "edit") => {
    setBanners((prev) => {
      if (mode === "create") {
        return [savedBanner, ...prev];
      }
      return prev.map((item) =>
        item.id === savedBanner.id ? savedBanner : item
      );
    });
  };

  const handleToggleActive = async (banner: Banner, nextActive: boolean) => {
    if (togglingId === banner.id) return;

    setTogglingId(banner.id);
    // Optimistic update so card state & tab counters respond instantly
    setBanners((prev) =>
      prev.map((item) =>
        item.id === banner.id ? { ...item, is_active: nextActive } : item
      )
    );

    try {
      const res = await fetch(`/api/admin/banners/${banner.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: nextActive }),
      });
      const json = (await res.json()) as { banner?: Banner; error?: string };

      if (!res.ok || !json.banner) {
        throw new Error(json.error ?? "Gagal memperbarui status banner.");
      }

      setBanners((prev) =>
        prev.map((item) => (item.id === banner.id ? json.banner! : item))
      );
      toast.success(
        nextActive
          ? "Banner diaktifkan dan tampil di beranda."
          : "Banner dipindahkan ke arsip."
      );
    } catch (err) {
      // Revert optimistic update on error
      setBanners((prev) =>
        prev.map((item) =>
          item.id === banner.id
            ? { ...item, is_active: banner.is_active }
            : item
        )
      );
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal memperbarui status banner."
      );
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="flex flex-col pb-8">
      <AdminPageHeader
        title="Banner Promo"
        action={
          <button
            type="button"
            onClick={openCreateSheet}
            className="flex h-9 cursor-pointer items-center gap-1.5 bg-primary px-4 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            <span>Banner</span>
          </button>
        }
      >
        <div className="flex flex-col gap-3">
          {/* Search Bar + Filter */}
          <div className="relative flex items-center gap-2">
            <div className="relative flex flex-1 items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-placeholder"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari Banner Promo ..."
                className="h-11 w-full rounded-none border border-border bg-card pr-3 pl-9 text-base text-foreground outline-none transition-colors placeholder:text-placeholder focus:border-primary"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowSort((prev) => !prev)}
              aria-label="Filter dan urutkan banner"
              className={cn(
                "flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center border transition-colors",
                showSort || sortBy !== "order"
                  ? "border-primary bg-background text-primary"
                  : "border-border bg-card text-accent hover:bg-background"
              )}
            >
              <Filter className="h-4 w-4" strokeWidth={1.75} />
            </button>

            {showSort ? (
              <div className="absolute top-12 right-0 z-30 flex w-44 flex-col border border-border bg-card">
                {[
                  { key: "order" as const, label: "Urutan Tampil (1-3)" },
                  { key: "newest" as const, label: "Terbaru Diupload" },
                  { key: "oldest" as const, label: "Terlama Diupload" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setSortBy(opt.key);
                      setShowSort(false);
                    }}
                    className={cn(
                      "cursor-pointer px-3 py-2 text-left text-base",
                      sortBy === opt.key
                        ? "bg-background font-medium text-primary"
                        : "text-foreground hover:bg-background"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter status banner promo"
            className="flex w-full items-center gap-2.5 overflow-x-auto pt-2 pr-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const badgeCount =
                tab.key === "active"
                  ? activeCount
                  : tab.key === "archived"
                    ? archivedCount
                    : 0;
              const showBadge =
                (tab.key === "active" || tab.key === "archived") &&
                badgeCount > 0;

              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    "relative shrink-0 cursor-pointer whitespace-nowrap px-3 py-1.5 text-base font-normal transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-background text-primary hover:bg-secondary"
                  )}
                >
                  {tab.label}
                  {showBadge ? (
                    <span
                      className={cn(
                        "absolute -top-2 -right-2 flex min-w-[18px] items-center justify-center px-1 py-0.5 text-label leading-none font-semibold",
                        tab.key === "active"
                          ? "bg-accent text-primary-foreground"
                          : "bg-status-default-text text-primary-foreground"
                      )}
                    >
                      {badgeCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </AdminPageHeader>

      {/* Daftar Kartu Banner Promo */}
      <div className="px-4 pt-4">
        {filteredBanners.length === 0 ? (
          <div className="flex flex-col items-center gap-2 border border-dashed border-border bg-card px-4 py-14 text-center">
            <ImageOff
              className="h-10 w-10 text-placeholder"
              strokeWidth={1.25}
            />
            <p className="text-h3 font-medium text-primary">
              Belum ada banner promo
            </p>
            <p className="text-base text-muted-foreground">
              {search.trim()
                ? "Tidak ditemukan banner yang cocok dengan pencarian."
                : activeTab === "archived"
                  ? "Belum ada banner promo yang diarsipkan."
                  : activeTab === "active"
                    ? "Belum ada banner promo yang sedang aktif."
                    : "Tambahkan banner promo pertama Anda melalui tombol + Banner."}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredBanners.map((banner) => {
              const title = banner.alt_text?.trim() || "Banner Tanpa Judul";
              const isToggling = togglingId === banner.id;

              return (
                <article
                  key={banner.id}
                  className="flex flex-col gap-3 border border-border bg-card p-3.5"
                >
                  {/* Header Card: Judul + Toggle Aktif/Nonaktif */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <h2 className="truncate text-h3 font-medium text-primary">
                        {title}
                      </h2>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "px-1.5 py-0.5 text-label font-semibold",
                            banner.is_active
                              ? "bg-status-success-bg text-status-success-text"
                              : "bg-status-default-bg text-status-default-text"
                          )}
                        >
                          {banner.is_active ? "Aktif" : "Arsip"}
                        </span>
                        <span className="bg-secondary px-1.5 py-0.5 text-label font-semibold text-secondary-foreground">
                          Urutan {banner.sort_order}
                        </span>
                      </div>
                    </div>

                    <BannerToggleSwitch
                      checked={banner.is_active}
                      disabled={isToggling}
                      ariaLabel={`Status tampilkan ${title}`}
                      onCheckedChange={(checked) =>
                        void handleToggleActive(banner, checked)
                      }
                    />
                  </div>

                  {/* Preview Gambar Banner */}
                  <div className="relative aspect-412/176 w-full overflow-hidden border border-divider bg-muted">
                    {banner.image_url ? (
                      <img
                        src={banner.image_url}
                        alt={title}
                        className={cn(
                          "h-full w-full object-cover transition-opacity",
                          !banner.is_active && "opacity-60"
                        )}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-caption text-placeholder">
                        Tidak ada gambar
                      </div>
                    )}
                  </div>

                  {/* Footer Card: Tanggal Upload + Tombol Edit Banner */}
                  <div className="flex items-center justify-between gap-3 border-t border-divider pt-3">
                    <p className="text-caption text-muted-foreground">
                      Diupload {formatUploadDate(banner.created_at)}
                    </p>

                    <button
                      type="button"
                      onClick={() => openEditSheet(banner)}
                      className="flex h-8 cursor-pointer items-center gap-1.5 border border-border bg-background px-3 text-base font-medium text-primary transition-colors hover:border-primary hover:bg-secondary"
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Edit Banner</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Sheet Tambah / Edit Banner */}
      {sheetOpen ? (
        <BannerFormSheet
          key={`${sheetMode}-${editingBanner?.id ?? "new"}`}
          open={sheetOpen}
          mode={sheetMode}
          banner={editingBanner}
          onClose={() => setSheetOpen(false)}
          onSaved={handleSaved}
        />
      ) : null}
    </div>
  );
}
