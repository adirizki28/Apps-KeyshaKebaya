import { Suspense } from "react";
import Link from "next/link";
import { PrintLabelClient } from "@/components/admin/PrintLabelClient";
import { requireAdmin } from "@/lib/auth/admin";
import { formatCourierLabel } from "@/lib/order-utils";
import { getResolvedStoreSettings } from "@/lib/store-settings-server";
import { createAdminClient } from "@/lib/supabase/admin";

async function LabelContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await paramsPromise;
  const admin = createAdminClient();

  const { data: order } = await admin
    .from("orders")
    .select(
      `
      id,
      order_number,
      status,
      customer_name,
      customer_phone,
      shipping_address,
      shipping_city,
      shipping_province,
      shipping_postal_code,
      shipping_courier,
      shipping_service,
      tracking_number,
      order_items ( product_name, quantity )
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (!order) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
        <p className="text-h3 font-medium text-primary">
          Pesanan tidak ditemukan
        </p>
        <Link
          href="/admin/pesanan"
          className="flex h-10 items-center justify-center bg-primary px-5 text-base text-primary-foreground"
        >
          Kembali
        </Link>
      </div>
    );
  }

  const s = String(order.status ?? "").toLowerCase();
  const isUnpaidOrCancelled =
    s === "pending" ||
    s === "unpaid" ||
    s === "cancelled" ||
    s === "expired" ||
    s === "refunded";

  if (!order.tracking_number || isUnpaidOrCancelled) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
        <p className="text-h3 font-medium text-primary">
          Resi belum tersedia untuk pesanan ini
        </p>
        <p className="text-base text-muted-foreground">
          Label cetak hanya tersedia setelah pesanan lunas dan nomor resi sudah
          diterbitkan.
        </p>
        <Link
          href={`/admin/pesanan/${order.id}`}
          className="mt-2 flex h-10 items-center justify-center bg-primary px-5 text-base text-primary-foreground"
        >
          Kembali ke Detail Pesanan
        </Link>
      </div>
    );
  }

  const { courierLabel, serviceLabel } = formatCourierLabel(
    order.shipping_courier,
    order.shipping_service
  );

  const recipientAddress = [
    order.shipping_address,
    order.shipping_city,
    order.shipping_province,
    order.shipping_postal_code,
  ]
    .filter(Boolean)
    .join(", ");

  const items = (
    (order.order_items as Array<{
      product_name: string;
      quantity: number;
    }>) ?? []
  ).map((i) => ({ name: i.product_name, quantity: i.quantity }));

  const storeSettings = await getResolvedStoreSettings();

  return (
    <PrintLabelClient
      orderId={order.id}
      orderNumber={order.order_number}
      courierLabel={courierLabel || "Kurir"}
      serviceLabel={serviceLabel}
      trackingNumber={order.tracking_number ?? ""}
      recipientName={order.customer_name}
      recipientPhone={order.customer_phone}
      recipientAddress={recipientAddress}
      senderName={storeSettings.origin_contact_name || "Keysha Kebaya"}
      senderPhone={storeSettings.origin_contact_phone || "-"}
      senderAddress={
        [storeSettings.origin_address, storeSettings.origin_postal_code]
          .filter(Boolean)
          .join(", ") || "Sukabumi, Jawa Barat"
      }
      items={items}
    />
  );
}

export default function AdminOrderLabelPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="h-96 w-full animate-pulse bg-muted" />
      }
    >
      <LabelContent paramsPromise={params} />
    </Suspense>
  );
}
