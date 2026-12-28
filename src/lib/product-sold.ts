import { createAdminClient } from "@/lib/supabase/admin";

const VALID_SOLD_STATUSES = ["paid", "processing", "shipped", "delivered"];

/**
 * Menghitung total kuantitas terjual untuk satu produk berdasarkan
 * order_items dari pesanan valid (paid/processing/shipped/delivered),
 * selaras dengan sumber data di panel Admin.
 * Hanya mengembalikan angka agregat (tanpa data pesanan/pembeli).
 */
export async function getProductSoldCount(productId: string): Promise<number> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("order_items")
      .select("quantity, orders!inner(status)")
      .eq("product_id", productId)
      .in("orders.status", VALID_SOLD_STATUSES);

    if (error || !data) {
      return 0;
    }

    return data.reduce((sum, row) => sum + Number(row.quantity ?? 0), 0);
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
    const { data, error } = await admin
      .from("order_items")
      .select("product_id, quantity, orders!inner(status)")
      .in("product_id", productIds)
      .in("orders.status", VALID_SOLD_STATUSES);

    if (error || !data) return result;

    for (const row of data) {
      const id = row.product_id as string | null;
      if (!id) continue;
      result.set(id, (result.get(id) ?? 0) + Number(row.quantity ?? 0));
    }

    return result;
  } catch {
    return result;
  }
}
