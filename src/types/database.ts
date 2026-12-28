export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "expired"
  | "refunded";

export type VoucherDiscountType = "percentage" | "fixed";

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  category: string;
  color: string;
  motif_code: string;
  sku: string;
  stock: number;
  weight_grams: number;
  sizes?: string[];
  images: string[];
  is_active: boolean;
  is_popular: boolean;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  user_id?: string | null;
  order_number: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_province: string;
  shipping_postal_code: string;
  shipping_courier: string | null;
  shipping_service: string | null;
  shipping_cost: number;
  subtotal: number;
  discount_amount: number;
  total_amount: number;
  voucher_code: string | null;
  status: OrderStatus;
  payment_method: string | null;
  midtrans_transaction_id?: string | null;
  midtrans_order_id?: string | null;
  va_number?: string | null;
  qr_url?: string | null;
  payment_url: string | null;
  paid_at: string | null;
  biteship_order_id: string | null;
  tracking_number: string | null;
  notes: string | null;
  expires_at?: string | null;
  estimated_arrival?: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  product_sku: string;
  size: string | null;
  color: string | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
  created_at: string;
}

export interface Voucher {
  id: string;
  code: string;
  description: string | null;
  discount_type: VoucherDiscountType;
  discount_value: number;
  min_purchase: number;
  max_discount: number | null;
  usage_limit: number | null;
  used_count: number;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StoreSettings {
  id: string;
  store_name: string;
  store_description: string | null;
  store_phone: string | null;
  store_email: string | null;
  store_address: string | null;
  origin_city_id: string | null;
  origin_postal_code: string | null;
  whatsapp_number: string | null;
  instagram_handle: string | null;
  is_maintenance: boolean;
  updated_at: string;
}

export interface Banner {
  id: string;
  image_url: string;
  link_url: string | null;
  alt_text: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export type AddressLabel = "Rumah" | "Kantor" | "Lainnya";

export interface Address {
  id: string;
  user_id: string | null;
  recipient_name: string;
  phone: string;
  full_address: string;
  village: string | null;
  district: string | null;
  city: string;
  province: string;
  postal_code: string;
  label: AddressLabel;
  latitude: number | null;
  longitude: number | null;
  is_default: boolean;
  created_at: string;
}

export type ProfileGender = "female" | "male";

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url?: string | null;
  birth_date?: string | null;
  gender?: ProfileGender | null;
  updated_at?: string | null;
  created_at?: string | null;
}

export interface PaymentMethod {
  id: string;
  code: string;
  label?: string | null;
  name?: string | null;
  subtitle?: string | null;
  description?: string | null;
  category?: string | null;
  sort_order: number;
  is_active: boolean;
}
