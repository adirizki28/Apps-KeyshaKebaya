import { Suspense } from "react";
import { AdminCustomersClient } from "@/components/admin/AdminCustomersClient";
import {
  computeCustomerDemographics,
  getCustomerSegment,
  isCountableOrderStatus,
  normalizeProfileGender,
  type CustomerSummary,
} from "@/lib/admin-customer";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ProfileGender } from "@/types/database";

function AdminCustomersSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4" aria-hidden="true">
      <div className="h-14 w-full animate-pulse bg-muted" />
      <div className="h-11 w-full animate-pulse bg-muted" />
      <div className="h-32 w-full animate-pulse bg-muted" />
      <div className="h-32 w-full animate-pulse bg-muted" />
    </div>
  );
}

interface ProfileRow {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: string | null;
  avatar_url?: string | null;
  birth_date?: string | null;
  gender?: string | null;
  created_at: string;
}

interface OrderRow {
  user_id: string | null;
  total_amount: number | null;
  status: string;
  created_at: string;
}

function getCurrentTimestampMs(): number {
  return Date.now();
}

async function AdminCustomersContent() {
  await requireAdmin();
  const admin = createAdminClient();

  const [profilesRes, ordersRes] = await Promise.all([
    admin
      .from("profiles")
      .select("id, full_name, phone, role, avatar_url, birth_date, gender, created_at")
      .order("created_at", { ascending: false }),
    admin
      .from("orders")
      .select("user_id, total_amount, status, created_at")
      .order("created_at", { ascending: false }),
  ]);

  const profiles = (profilesRes.data as ProfileRow[] | null) ?? [];
  const orders = (ordersRes.data as OrderRow[] | null) ?? [];

  const usersWithAnyOrder = new Set<string>();
  for (const order of orders) {
    if (order.user_id) usersWithAnyOrder.add(order.user_id);
  }

  const visibleProfiles = profiles.filter(
    (profile) => profile.role !== "admin" || usersWithAnyOrder.has(profile.id)
  );

  const statsMap = new Map<
    string,
    { count: number; totalSpent: number; lastOrderAt: string | null }
  >();

  for (const order of orders) {
    if (!order.user_id) continue;
    if (!isCountableOrderStatus(order.status)) continue;

    const current = statsMap.get(order.user_id) ?? {
      count: 0,
      totalSpent: 0,
      lastOrderAt: null,
    };

    current.count += 1;
    current.totalSpent += Number(order.total_amount ?? 0);
    if (
      !current.lastOrderAt ||
      new Date(order.created_at).getTime() >
        new Date(current.lastOrderAt).getTime()
    ) {
      current.lastOrderAt = order.created_at;
    }

    statsMap.set(order.user_id, current);
  }

  const customers: CustomerSummary[] = visibleProfiles
    .map((profile) => {
      const stat = statsMap.get(profile.id) ?? {
        count: 0,
        totalSpent: 0,
        lastOrderAt: null,
      };
      const normalizedGender: ProfileGender | null = normalizeProfileGender(
        profile.gender
      );

      return {
        id: profile.id,
        full_name: profile.full_name?.trim() || "Pelanggan Tanpa Nama",
        phone: profile.phone?.trim() || null,
        avatar_url: profile.avatar_url?.trim() || null,
        birth_date: profile.birth_date ? String(profile.birth_date).slice(0, 10) : null,
        gender: normalizedGender,
        created_at: profile.created_at,
        segment: getCustomerSegment(stat.count),
        total_orders: stat.count,
        total_spent: stat.totalSpent,
        last_order_at: stat.lastOrderAt,
      };
    })
    .sort((a, b) => {
      if (b.total_spent !== a.total_spent) {
        return b.total_spent - a.total_spent;
      }
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });

  const demographics = computeCustomerDemographics(
    customers,
    getCurrentTimestampMs()
  );

  return (
    <AdminCustomersClient customers={customers} demographics={demographics} />
  );
}

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={<AdminCustomersSkeleton />}>
      <AdminCustomersContent />
    </Suspense>
  );
}
