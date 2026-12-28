"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search, Users } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import {
  getInitials,
  type CustomerDemographics,
  type CustomerSummary,
} from "@/lib/admin-customer";
import { cn, formatRupiah } from "@/lib/utils";

type CustomerTab = "all" | "member" | "new";

const TABS: Array<{ key: CustomerTab; label: string }> = [
  { key: "all", label: "Semua" },
  { key: "member", label: "Member" },
  { key: "new", label: "Baru" },
];

export function AdminCustomersClient({
  customers,
  demographics,
}: {
  customers: CustomerSummary[];
  demographics: CustomerDemographics;
}) {
  const [activeTab, setActiveTab] = useState<CustomerTab>("all");
  const [search, setSearch] = useState("");

  const memberCount = useMemo(
    () => customers.filter((c) => c.segment === "member").length,
    [customers]
  );

  const newCount = useMemo(
    () => customers.filter((c) => c.segment === "new").length,
    [customers]
  );

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    const digitsQuery = query.replace(/\D/g, "");

    return customers.filter((customer) => {
      if (activeTab === "member" && customer.segment !== "member") return false;
      if (activeTab === "new" && customer.segment !== "new") return false;

      if (!query) return true;
      const nameMatch = customer.full_name.toLowerCase().includes(query);
      const rawPhone = (customer.phone ?? "").toLowerCase();
      const phoneMatch =
        rawPhone.includes(query) ||
        (digitsQuery.length > 0 && rawPhone.replace(/\D/g, "").includes(digitsQuery));

      return nameMatch || phoneMatch;
    });
  }, [customers, activeTab, search]);

  return (
    <div className="flex flex-col pb-8">
      <AdminPageHeader title="Pelanggan">
        <div className="flex flex-col gap-3">
          {/* Search Bar */}
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3 h-4 w-4 text-placeholder"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari Nama atau No. WA Pelanggan ..."
              className="h-11 w-full rounded-none border border-border bg-card pr-3 pl-9 text-base text-foreground outline-none transition-colors placeholder:text-placeholder focus:border-primary"
            />
          </div>

          {/* Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter kategori pelanggan"
            className="flex w-full items-center gap-2.5 overflow-x-auto pt-2 pr-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const badgeCount =
                tab.key === "member"
                  ? memberCount
                  : tab.key === "new"
                    ? newCount
                    : 0;
              const showBadge =
                (tab.key === "member" || tab.key === "new") && badgeCount > 0;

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
                        tab.key === "member"
                          ? "bg-accent text-primary-foreground"
                          : "bg-status-info-text text-primary-foreground"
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

      {/* Ringkasan Demografi Pembeli */}
      <div className="px-4 pt-4">
        <section className="flex flex-col gap-3 border border-border bg-card p-3.5">
          <div className="flex items-center justify-between border-b border-divider pb-2">
            <h2 className="text-h3 font-medium text-primary">
              Demografi Pembeli
            </h2>
            <span className="text-label text-muted-foreground tabular-nums">
              {demographics.totalCompleteProfiles} profil lengkap
            </span>
          </div>

          {/* Jenis Kelamin */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-caption">
              <span className="text-muted-foreground">Jenis Kelamin</span>
              {demographics.totalWithGender > 0 ? (
                <span className="text-primary tabular-nums">
                  Perempuan {demographics.femalePercent}% ({demographics.femaleCount}) • Laki-laki {demographics.malePercent}% ({demographics.maleCount})
                </span>
              ) : (
                <span className="text-placeholder">Belum ada data</span>
              )}
            </div>
            <div className="flex h-2 w-full overflow-hidden bg-secondary">
              {demographics.totalWithGender > 0 ? (
                <>
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${demographics.femalePercent}%` }}
                  />
                  <div
                    className="h-full bg-accent transition-all"
                    style={{ width: `${demographics.malePercent}%` }}
                  />
                </>
              ) : null}
            </div>
          </div>

          {/* Distribusi Usia */}
          <div className="flex flex-col gap-1.5">
            <span className="text-caption text-muted-foreground">
              Kelompok Usia (Tahun)
            </span>
            <div
              className={cn(
                "grid gap-2",
                demographics.ageBuckets.length > 4
                  ? "grid-cols-5"
                  : "grid-cols-4"
              )}
            >
              {demographics.ageBuckets.map((bucket) => (
                <div
                  key={bucket.label}
                  className="flex flex-col items-center gap-0.5 border border-divider bg-background py-2"
                >
                  <span className="text-label text-muted-foreground">
                    {bucket.label}
                  </span>
                  <span className="text-base font-semibold text-primary tabular-nums">
                    {bucket.count}
                  </span>
                  <span className="text-label text-placeholder tabular-nums">
                    {bucket.percent}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Daftar Card Pelanggan */}
      <div className="px-4 pt-4">
        {filteredCustomers.length === 0 ? (
          <div className="flex flex-col items-center gap-2 border border-dashed border-border bg-card px-4 py-14 text-center">
            <Users
              className="h-10 w-10 text-placeholder"
              strokeWidth={1.25}
            />
            <p className="text-h3 font-medium text-primary">
              Belum ada pelanggan
            </p>
            <p className="text-base text-muted-foreground">
              {search.trim()
                ? "Tidak ditemukan pelanggan yang cocok dengan pencarian."
                : activeTab === "member"
                  ? "Belum ada pelanggan dengan kategori Member."
                  : activeTab === "new"
                    ? "Belum ada pelanggan baru saat ini."
                    : "Data pelanggan yang terdaftar akan tampil di sini."}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredCustomers.map((customer) => {
              const isMember = customer.segment === "member";
              return (
                <Link
                  key={customer.id}
                  href={`/admin/customers/${customer.id}`}
                  className="flex flex-col gap-3 border border-border bg-card p-3.5 transition-colors hover:border-primary"
                >
                  {/* Bagian Atas: Avatar, Nama, WA, Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-h3 font-medium text-primary">
                        {customer.avatar_url ? (
                          <img
                            src={customer.avatar_url}
                            alt={customer.full_name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          getInitials(customer.full_name)
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="truncate text-h3 font-medium text-primary">
                          {customer.full_name}
                        </p>
                        <p className="truncate text-caption text-muted-foreground tabular-nums">
                          {customer.phone || "Belum ada No. WA"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        "shrink-0 px-2 py-0.5 text-caption font-medium",
                        isMember
                          ? "bg-status-success-bg text-status-success-text"
                          : "bg-status-info-bg text-status-info-text"
                      )}
                    >
                      {isMember ? "Member" : "Baru"}
                    </span>
                  </div>

                  {/* Bagian Bawah: Jumlah Pesanan, Total Belanja, Chevron */}
                  <div className="flex items-center justify-between gap-3 border-t border-divider pt-3">
                    <div className="grid min-w-0 flex-1 grid-cols-2 gap-3">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-caption text-muted-foreground">
                          Jumlah Pesanan
                        </span>
                        <span className="text-h3 font-semibold text-primary tabular-nums">
                          {customer.total_orders}
                        </span>
                      </div>

                      <div className="flex flex-col gap-0.5 border-l border-divider pl-3">
                        <span className="text-caption text-muted-foreground">
                          Total Belanja
                        </span>
                        <span className="truncate text-h3 font-semibold text-primary tabular-nums">
                          {formatRupiah(customer.total_spent)}
                        </span>
                      </div>
                    </div>

                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-muted-foreground"
                      strokeWidth={1.75}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
