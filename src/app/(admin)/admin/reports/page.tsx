import { Suspense } from "react";
import { AdminReportsClient } from "@/components/admin/AdminReportsClient";
import type { ReportOrder, ReportOrderItem } from "@/lib/admin-report";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrderStatus } from "@/types/database";

function AdminReportsSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4" aria-hidden="true">
      <div className="h-14 w-full animate-pulse bg-muted" />
      <div className="grid grid-cols-2 gap-2.5">
        <div className="h-20 animate-pulse bg-muted" />
        <div className="h-20 animate-pulse bg-muted" />
        <div className="h-20 animate-pulse bg-muted" />
        <div className="h-20 animate-pulse bg-muted" />
      </div>
      <div className="h-48 w-full animate-pulse bg-muted" />
      <div className="h-44 w-full animate-pulse bg-muted" />
    </div>
  );
}

interface RawOrderItemRow {
  id: string;
  product_id: string | null;
  product_name: string;
  product_image: string | null;
  quantity: number | null;
  unit_price: number | null;
  subtotal: number | null;
  products: { images?: string[] | null; name?: string | null } | null;
}

interface RawOrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  status: OrderStatus;
  voucher_code: string | null;
  subtotal: number | null;
  discount_amount: number | null;
  shipping_cost: number | null;
  total_amount: number | null;
  created_at: string;
  order_items: RawOrderItemRow[] | null;
}

function getCurrentTimestampMs(): number {
  return Date.now();
}

async function AdminReportsContent() {
  await requireAdmin();
  const admin = createAdminClient();

  const { data } = await admin
    .from("orders")
    .select(
      `
      id,
      order_number,
      customer_name,
      status,
      voucher_code,
      subtotal,
      discount_amount,
      shipping_cost,
      total_amount,
      created_at,
      order_items (
        id,
        product_id,
        product_name,
        product_image,
        quantity,
        unit_price,
        subtotal,
        products ( images, name )
      )
    `
    )
    .order("created_at", { ascending: false });

  const rawOrders = (data as unknown as RawOrderRow[] | null) ?? [];

  const orders: ReportOrder[] = rawOrders.map((order) => {
    const items: ReportOrderItem[] = (order.order_items ?? []).map((item) => {
      const joinedImage =
        Array.isArray(item.products?.images) && item.products.images.length > 0
          ? item.products.images[0]
          : null;
      return {
        id: item.id,
        product_id: item.product_id,
        product_name: item.product_name || item.products?.name || "Produk",
        product_image: item.product_image || joinedImage,
        quantity: Number(item.quantity ?? 0),
        unit_price: Number(item.unit_price ?? 0),
        subtotal: Number(item.subtotal ?? 0),
      };
    });

    return {
      id: order.id,
      order_number: order.order_number,
      customer_name: order.customer_name || "Pelanggan",
      status: order.status,
      voucher_code: order.voucher_code,
      subtotal: Number(order.subtotal ?? 0),
      discount_amount: Number(order.discount_amount ?? 0),
      shipping_cost: Number(order.shipping_cost ?? 0),
      total_amount: Number(order.total_amount ?? 0),
      created_at: order.created_at,
      items,
    };
  });

  const referenceNowMs = getCurrentTimestampMs();

  return (
    <AdminReportsClient orders={orders} referenceNowMs={referenceNowMs} />
  );
}

export default function AdminReportsPage() {
  return (
    <Suspense fallback={<AdminReportsSkeleton />}>
      <AdminReportsContent />
    </Suspense>
  );
}
