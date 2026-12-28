import { createAdminClient } from "@/lib/supabase/admin";

const VALID_SOLD_STATUSES = ["paid", "processing", "shipped", "delivered"];
const PAGE_SIZE = 1000;

/**
 * Menghitung total kuantitas terjual untuk satu produk berdasarkan
 * order_items dari pesanan valid (paid/processing/shipped/delivered),
 * selaras dengan sumber data di panel Admin.
 * Menggunakan pagination loop agar tidak terpotong batas default 1.000 baris Supabase.
 */
export async function getProductSoldCount(productId: string): Promise<number> {
  try {
    const admin = createAdminClient();
    let total = 0;
    let offset = 0;

    while (true) {
      const { data, error } = await admin
        .from("order_items")
        .select("quantity, orders!inner(status)")
        .eq("product_id", productId)
        .in("orders.status", VALID_SOLD_STATUSES)
        .range(offset, offset + PAGE_SIZE - 1);

      if (error || !data || data.length === 0) {
        break;
      }

      for (const row of data) {
        total += Number(row.quantity ?? 0);
      }

      if (data.length < PAGE_SIZE) {
        break;
      }
      offset += PAGE_SIZE;
    }

    return total;
  } catch {
    return 0;
  }
}

export async function getProductSoldCounts(
  productIds: string[]
): Promise<Map<string, number>> {
  const result = new Map<string, number>();
  if (productIds.length === 0) return result;

  try {
    const admin = createAdminClient();
    let offset = 0;

    while (true) {
      const { data, error } = await admin
        .from("order_items")
        .select("product_id, quantity, orders!inner(status)")
        .in("product_id", productIds)
        .in("orders.status", VALID_SOLD_STATUSES)
        .range(offset, offset + PAGE_SIZE - 1);

      if (error || !data || data.length === 0) {
        break;
      }

      for (const row of data) {
        const id = row.product_id as string | null;
        if (!id) continue;
        result.set(id, (result.get(id) ?? 0) + Number(row.quantity ?? 0));
      }

      if (data.length < PAGE_SIZE) {
        break;
      }
      offset += PAGE_SIZE;
    }

    return result;
  } catch {
    return result;
  }
}
