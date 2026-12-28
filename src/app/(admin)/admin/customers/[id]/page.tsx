import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AdminCustomerDetailClient } from "@/components/admin/AdminCustomerDetailClient";
import {
  formatFullAddress,
  getCustomerSegment,
  isCountableOrderStatus,
  normalizeProfileGender,
  type CustomerOrderItemSummary,
  type CustomerProfileDetail,
} from "@/lib/admin-customer";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrderStatus } from "@/types/database";

function AdminCustomerDetailSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4" aria-hidden="true">
      <div className="h-14 w-full animate-pulse bg-muted" />
      <div className="h-44 w-full animate-pulse bg-muted" />
      <div className="h-24 w-full animate-pulse bg-muted" />
      <div className="h-28 w-full animate-pulse bg-muted" />
    </div>
  );
}

interface AddressRow {
  full_address: string | null;
  village: string | null;
  district: string | null;
  city: string | null;
  province: string | null;
  postal_code: string | null;
  is_default: boolean;
  created_at: string;
}

interface OrderWithItemsRow {
  id: string;
  order_number: string;
  status: OrderStatus;
  total_amount: number | null;
  shipping_address: string | null;
  shipping_city: string | null;
  shipping_province: string | null;
  shipping_postal_code: string | null;
  customer_phone: string | null;
  created_at: string;
  order_items: Array<{ quantity: number | null }> | null;
}

function getCurrentTimestampMs(): number {
  return Date.now();
}

async function AdminCustomerDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const admin = createAdminClient();

  const [profileRes, addressesRes, ordersRes] = await Promise.all([
    admin
      .from("profiles")
      .select(
        "id, full_name, phone, avatar_url, birth_date, gender, role, created_at"
      )
      .eq("id", id)
      .maybeSingle(),
    admin
      .from("addresses")
      .select(
        "full_address, village, district, city, province, postal_code, is_default, created_at"
      )
      .eq("user_id", id)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(1),
    admin
      .from("orders")
      .select(
        `
        id,
        order_number,
        status,
        total_amount,
        shipping_address,
        shipping_city,
        shipping_province,
        shipping_postal_code,
        customer_phone,
        created_at,
        order_items ( quantity )
      `
      )
      .eq("user_id", id)
      .order("created_at", { ascending: false }),
  ]);

  const profile = profileRes.data;
  if (!profile) {
    notFound();
  }

  const addressRow = ((addressesRes.data as AddressRow[] | null) ?? [])[0] ?? null;
  const orderRows = (ordersRes.data as OrderWithItemsRow[] | null) ?? [];

  const formattedAddress = addressRow
    ? formatFullAddress(addressRow)
    : orderRows[0]
      ? formatFullAddress({
          full_address: orderRows[0].shipping_address,
          city: orderRows[0].shipping_city,
          province: orderRows[0].shipping_province,
          postal_code: orderRows[0].shipping_postal_code,
        })
      : null;

  const orders: CustomerOrderItemSummary[] = orderRows.map((order) => ({
    id: order.id,
    order_number: order.order_number,
    status: order.status,
    total_amount: Number(order.total_amount ?? 0),
    product_count: (order.order_items ?? []).reduce(
      (sum, item) => sum + Number(item.quantity ?? 0),
      0
    ),
    created_at: order.created_at,
  }));

  const countableCount = orders.filter((order) =>
    isCountableOrderStatus(order.status)
  ).length;

  const customer: CustomerProfileDetail = {
    id: profile.id,
    full_name: profile.full_name?.trim() || "Pelanggan Tanpa Nama",
    phone:
      profile.phone?.trim() ||
      orderRows[0]?.customer_phone?.trim() ||
      null,
    avatar_url: profile.avatar_url?.trim() || null,
    birth_date: profile.birth_date
      ? String(profile.birth_date).slice(0, 10)
      : null,
    gender: normalizeProfileGender(profile.gender),
    address: formattedAddress,
    created_at: profile.created_at,
    segment: getCustomerSegment(countableCount),
    orders,
  };

  const referenceNowMs = getCurrentTimestampMs();

  return (
    <AdminCustomerDetailClient
      customer={customer}
      referenceNowMs={referenceNowMs}
    />
  );
}

export default function AdminCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<AdminCustomerDetailSkeleton />}>
      <AdminCustomerDetailContent params={params} />
    </Suspense>
  );
}
