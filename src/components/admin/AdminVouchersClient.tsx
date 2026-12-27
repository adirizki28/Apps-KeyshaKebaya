"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Filter, Pencil, Plus, Search, Ticket } from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { BannerToggleSwitch } from "@/components/admin/BannerToggleSwitch";
import {
  formatVoucherExpiry,
  isVoucherActive,
  isVoucherExpired,
  type AdminVoucher,
} from "@/lib/admin-voucher";
import { cn, formatRupiah } from "@/lib/utils";

type VoucherTab = "all" | "active" | "inactive";
type VoucherSort = "newest" | "discount_desc" | "expiry_asc";

const TABS: Array<{ key: VoucherTab; label: string }> = [
  { key: "all", label: "Semua" },
  { key: "active", label: "Aktif" },
  { key: "inactive", label: "Berakhir/Nonaktif" },
];

export function AdminVouchersClient({
  initialVouchers,
}: {
  initialVouchers: AdminVoucher[];
}) {
  const [vouchers, setVouchers] = useState<AdminVoucher[]>(initialVouchers);
  const [activeTab, setActiveTab] = useState<VoucherTab>("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<VoucherSort>("newest");
  const [showSort, setShowSort] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const activeCount = useMemo(
    () => vouchers.filter((item) => isVoucherActive(item)).length,
    [vouchers]
  );

  const inactiveCount = useMemo(
    () => vouchers.filter((item) => !isVoucherActive(item)).length,
    [vouchers]
  );

  const filteredVouchers = useMemo(() => {
    const query = search.trim().toLowerCase();

    const list = vouchers.filter((voucher) => {
      const active = isVoucherActive(voucher);
      if (activeTab === "active" && !active) return false;
      if (activeTab === "inactive" && active) return false;

      if (!query) return true;
      const categoryLabel =
        voucher.category === "member" ? "voucher member" : "voucher promo";
      return (
        voucher.code.toLowerCase().includes(query) ||
        categoryLabel.includes(query)
      );
    });

    const sorted = [...list];
    if (sortBy === "discount_desc") {
      sorted.sort((a, b) => b.discount_percent - a.discount_percent);
    } else if (sortBy === "expiry_asc") {
      sorted.sort((a, b) => {
        const aTime = a.expires_at ? new Date(a.expires_at).getTime() : Infinity;
        const bTime = b.expires_at ? new Date(b.expires_at).getTime() : Infinity;
        return aTime - bTime;
      });
    } else {
      sorted.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }

    return sorted;
  }, [vouchers, activeTab, search, sortBy]);

  const handleToggleActive = async (
    voucher: AdminVoucher,
    nextActive: boolean
  ) => {
    if (togglingId === voucher.id) return;

    setTogglingId(voucher.id);
    setVouchers((prev) =>
      prev.map((item) =>
        item.id === voucher.id ? { ...item, is_active: nextActive } : item
      )
    );

    try {
      const res = await fetch(`/api/admin/vouchers/${voucher.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: nextActive }),
      });
      const json = (await res.json()) as {
        voucher?: AdminVoucher;
        error?: string;
      };

      if (!res.ok || !json.voucher) {
        throw new Error(json.error ?? "Gagal memperbarui status voucher.");
      }

      setVouchers((prev) =>
        prev.map((item) => (item.id === voucher.id ? json.voucher! : item))
      );
      toast.success(
        nextActive
          ? `Voucher ${voucher.code} diaktifkan.`
          : `Voucher ${voucher.code} dinonaktifkan.`
      );
    } catch (err) {
      setVouchers((prev) =>
        prev.map((item) =>
          item.id === voucher.id
            ? { ...item, is_active: voucher.is_active }
            : item
        )
      );
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal memperbarui status voucher."
      );
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="flex flex-col pb-8">
      <AdminPageHeader
        title="Voucher"
        action={
          <Link
            href="/admin/vouchers/new"
            className="flex h-9 items-center gap-1.5 bg-primary px-4 text-base font-normal text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            <span>Voucher</span>
          </Link>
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
                placeholder="Cari Voucher/Kode Promo ..."
                className="h-11 w-full rounded-none border border-border bg-card pr-3 pl-9 text-base text-foreground outline-none transition-colors placeholder:text-placeholder focus:border-primary"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowSort((prev) => !prev)}
              aria-label="Filter dan urutkan voucher"
              className={cn(
                "flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center border transition-colors",
                showSort || sortBy !== "newest"
                  ? "border-primary bg-background text-primary"
                  : "border-border bg-card text-accent hover:bg-background"
              )}
            >
              <Filter className="h-4 w-4" strokeWidth={1.75} />
            </button>

            {showSort ? (
              <div className="absolute top-12 right-0 z-30 flex w-44 flex-col border border-border bg-card">
                {[
                  { key: "newest" as const, label: "Terbaru" },
                  { key: "discount_desc" as const, label: "Diskon Tertinggi" },
                  { key: "expiry_asc" as const, label: "Segera Berakhir" },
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
            aria-label="Filter status voucher"
            className="flex w-full items-center gap-2.5 overflow-x-auto pt-2 pr-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const badgeCount =
                tab.key === "active"
                  ? activeCount
                  : tab.key === "inactive"
                    ? inactiveCount
                    : 0;
              const showBadge =
                (tab.key === "active" || tab.key === "inactive") &&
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

      {/* Daftar Card Voucher */}
      <div className="px-4 pt-4">
        {filteredVouchers.length === 0 ? (
          <div className="flex flex-col items-center gap-2 border border-dashed border-border bg-card px-4 py-14 text-center">
            <Ticket
              className="h-10 w-10 text-placeholder"
              strokeWidth={1.25}
            />
            <p className="text-h3 font-medium text-primary">
              Belum ada voucher
            </p>
            <p className="text-base text-muted-foreground">
              {search.trim()
                ? "Tidak ditemukan voucher yang cocok dengan pencarian."
                : activeTab === "active"
                  ? "Belum ada voucher aktif saat ini."
                  : activeTab === "inactive"
                    ? "Belum ada voucher yang berakhir atau nonaktif."
                    : "Tambahkan voucher pertama Anda melalui tombol + Voucher."}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredVouchers.map((voucher) => {
              const expired = isVoucherExpired(voucher.expires_at);
              const isToggling = togglingId === voucher.id;
              const isMember = voucher.category === "member";
              const statusLabel = expired
                ? "Berakhir"
                : voucher.is_active
                  ? "Aktif"
                  : "Nonaktif";

              return (
                <article
                  key={voucher.id}
                  className={cn(
                    "flex flex-col gap-3 border border-border bg-card p-3.5 transition-opacity",
                    (!voucher.is_active || expired) && "opacity-85"
                  )}
                >
                  {/* Baris Atas: Badge Kategori + Label & Toggle Switch */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "px-2 py-0.5 text-caption font-medium",
                        isMember
                          ? "bg-status-warning-bg text-status-warning-text"
                          : "bg-status-info-bg text-status-info-text"
                      )}
                    >
                      {isMember ? "Voucher Member" : "Voucher Promo"}
                    </span>

                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "text-caption font-medium",
                          expired
                            ? "text-status-action-text"
                            : voucher.is_active
                              ? "text-status-success-text"
                              : "text-status-default-text"
                        )}
                      >
                        {statusLabel}
                      </span>
                      <BannerToggleSwitch
                        checked={voucher.is_active}
                        disabled={isToggling}
                        ariaLabel={`Status aktif voucher ${voucher.code}`}
                        onCheckedChange={(checked) =>
                          void handleToggleActive(voucher, checked)
                        }
                      />
                    </div>
                  </div>

                  {/* Bagian Tengah: Kode Voucher + 3 Kolom Info */}
                  <div className="flex flex-col gap-2.5 border-y border-divider py-3">
                    <p className="font-serif text-display tracking-wide text-primary uppercase">
                      {voucher.code}
                    </p>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-caption text-muted-foreground">
                          Diskon
                        </span>
                        <span className="text-h3 font-semibold text-primary">
                          {voucher.discount_percent}%
                        </span>
                      </div>

                      <div className="flex flex-col gap-0.5 border-l border-divider pl-2">
                        <span className="text-caption text-muted-foreground">
                          Maks.
                        </span>
                        <span className="truncate text-h3 font-semibold text-primary">
                          {voucher.max_discount !== null &&
                          voucher.max_discount > 0
                            ? formatRupiah(voucher.max_discount)
                            : "-"}
                        </span>
                      </div>

                      <div className="flex flex-col gap-0.5 border-l border-divider pl-2">
                        <span className="text-caption text-muted-foreground">
                          Min. Belanja
                        </span>
                        <span className="truncate text-h3 font-semibold text-primary">
                          {formatRupiah(voucher.min_purchase)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Baris Bawah: Terpakai, Berakhir, Edit */}
                  <div className="flex items-end justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-0.5 text-caption text-muted-foreground">
                      <p>
                        Terpakai :{" "}
                        <span className="font-medium text-foreground">
                          {voucher.used_count}/{voucher.quota}
                        </span>
                      </p>
                      <p>
                        Berakhir :{" "}
                        <span
                          className={cn(
                            "font-medium",
                            expired
                              ? "text-status-action-text"
                              : "text-foreground"
                          )}
                        >
                          {formatVoucherExpiry(voucher.expires_at)}
                        </span>
                      </p>
                    </div>

                    <Link
                      href={`/admin/vouchers/${voucher.id}`}
                      className="flex h-8 shrink-0 items-center gap-1.5 border border-border bg-background px-3 text-base font-medium text-primary transition-colors hover:border-primary hover:bg-secondary"
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Edit</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
