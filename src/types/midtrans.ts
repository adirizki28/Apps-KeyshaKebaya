export type MidtransPaymentType =
  | "qris"
  | "gopay"
  | "shopeepay"
  | "bank_transfer"
  | "permata"
  | "echannel";

export type MidtransTransactionStatus =
  | "capture"
  | "settlement"
  | "pending"
  | "deny"
  | "cancel"
  | "expire"
  | "refund"
  | "partial_refund";

export interface MidtransTransactionDetails {
  order_id: string;
  gross_amount: number;
}

export interface MidtransItemDetail {
  id: string;
  price: number;
  quantity: number;
  name: string;
}

export interface MidtransCustomerDetails {
  first_name: string;
  email?: string;
  phone?: string;
}

export interface MidtransChargeRequest {
  payment_type: MidtransPaymentType;
  transaction_details: MidtransTransactionDetails;
  item_details?: MidtransItemDetail[];
  customer_details?: MidtransCustomerDetails;
  qris?: {
    acquirer?: "gopay" | "airpay shopee";
  };
  gopay?: {
    enable_callback?: boolean;
    callback_url?: string;
  };
  shopeepay?: {
    callback_url?: string;
  };
  bank_transfer?: {
    bank: "bca" | "bni" | "bri" | "permata" | "cimb";
  };
  echannel?: {
    bill_info1: string;
    bill_info2: string;
  };
  custom_expiry?: {
    order_time?: string;
    expiry_duration: number;
    unit: "second" | "minute" | "hour" | "day";
  };
}

export interface MidtransAction {
  name: string;
  method: string;
  url: string;
}

export interface MidtransVaNumber {
  bank: string;
  va_number: string;
}

export interface MidtransChargeResponse {
  status_code: string;
  status_message: string;
  transaction_id?: string;
  order_id?: string;
  merchant_id?: string;
  gross_amount?: string;
  currency?: string;
  payment_type?: string;
  transaction_time?: string;
  transaction_status?: MidtransTransactionStatus;
  fraud_status?: string;
  expiry_time?: string;
  actions?: MidtransAction[];
  va_numbers?: MidtransVaNumber[];
  permata_va_number?: string;
  biller_code?: string;
  bill_key?: string;
}

export interface MidtransWebhookPayload {
  transaction_time?: string;
  transaction_status: MidtransTransactionStatus;
  transaction_id: string;
  status_message?: string;
  status_code: string;
  signature_key: string;
  payment_type: string;
  order_id: string;
  merchant_id?: string;
  gross_amount: string;
  fraud_status?: string;
  currency?: string;
  settlement_time?: string;
}
