import { Resend } from "resend";
import { formatCourierLabel } from "@/lib/order-utils";
import { formatRupiah } from "@/lib/utils";

const DEFAULT_FROM = "Keysha Kebaya <noreply@keyshakebaya.shop>";

function getAppUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
}

function getFromAddress(): string {
  return process.env.EMAIL_FROM || DEFAULT_FROM;
}

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[email] RESEND_API_KEY belum diset, email dilewati.");
    return null;
  }
  return new Resend(apiKey);
}

const PAYMENT_LABELS: Record<string, string> = {
  qris: "QRIS",
  QRIS: "QRIS",
  bca_va: "BCA Virtual Account",
  mandiri_va: "Mandiri Bill Payment / VA",
  bni_va: "BNI Virtual Account",
  bri_va: "BRI Virtual Account",
  permata_va: "Permata Virtual Account",
  SEABANK: "Virtual Account",
};

function formatPaymentLabel(code?: string | null): string {
  if (!code) return "-";
  return PAYMENT_LABELS[code] ?? code;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getEmailLogoUrl(): string {
  const appUrl = getAppUrl();
  if (appUrl.startsWith("https://")) {
    return `${appUrl}/logo.png`;
  }
  return "https://keyshakebaya.shop/logo.png";
}

function renderEmailLayout({
  title,
  preheader,
  contentHtml,
}: {
  title: string;
  preheader: string;
  contentHtml: string;
}): string {
  const logoUrl = getEmailLogoUrl();

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF8F5;font-family:Inter,Arial,Helvetica,sans-serif;color:#262220;">
  <span style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</span>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FAF8F5;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;background-color:#FFFFFF;border:1px solid #E6E0D8;">
          <!-- Header -->
          <tr>
            <td style="padding:24px 24px 16px;border-bottom:1px solid #EAE5DF;">
              <img src="${logoUrl}" alt="Keysha Kebaya" width="140" style="display:block;height:36px;width:auto;max-width:160px;object-fit:contain;border:0;outline:none;text-decoration:none;" />
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="padding:24px;">
              ${contentHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:16px 24px;border-top:1px solid #EAE5DF;background-color:#FAF8F5;text-align:center;">
              <p style="margin:0;font-size:11px;line-height:1.5;color:#9E958C;">
                Email ini dikirim otomatis oleh Keysha Kebaya. Mohon tidak membalas email ini.<br/>
                &copy; 2026 Keysha Kebaya. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderButton(href: string, label: string): string {
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:24px;">
    <tr>
      <td align="center" style="background-color:#262220;">
        <a href="${href}" style="display:block;padding:13px 20px;font-size:13px;font-weight:500;color:#FFFFFF;text-decoration:none;text-align:center;">
          ${escapeHtml(label)}
        </a>
      </td>
    </tr>
  </table>`;
}

export interface EmailOrderItem {
  name: string;
  quantity: number;
  price: number;
}

export async function sendOrderCreatedEmail({
  to,
  customerName,
  orderId,
  orderNumber,
  items,
  subtotal,
  shippingCost,
  discountAmount = 0,
  totalAmount,
  paymentMethod,
}: {
  to: string;
  customerName: string;
  orderId: string;
  orderNumber: string;
  items: EmailOrderItem[];
  subtotal: number;
  shippingCost: number;
  discountAmount?: number;
  totalAmount: number;
  paymentMethod: string;
}) {
  const resend = getResendClient();
  if (!resend || !to) return;

  const payUrl = `${getAppUrl()}/pesanan/${orderId}/bayar`;
  const itemsRows = items
    .map(
      (item) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #EAE5DF;font-size:13px;color:#262220;">
          ${escapeHtml(item.name)} <span style="color:#9E958C;">&times; ${item.quantity}</span>
        </td>
        <td align="right" style="padding:8px 0;border-bottom:1px solid #EAE5DF;font-size:13px;color:#262220;white-space:nowrap;">
          ${formatRupiah(item.price * item.quantity)}
        </td>
      </tr>`
    )
    .join("");

  const html = renderEmailLayout({
    title: `Pesanan #${orderNumber} Menunggu Pembayaran`,
    preheader: `Pesanan ${orderNumber} berhasil dibuat. Selesaikan pembayaran sebesar ${formatRupiah(totalAmount)}.`,
    contentHtml: `
      <p style="margin:0 0 8px;font-size:18px;font-weight:500;color:#262220;">Pesanan Berhasil Dibuat</p>
      <p style="margin:0 0 20px;font-size:13px;line-height:1.5;color:#5E5650;">
        Halo ${escapeHtml(customerName)}, terima kasih telah berbelanja di Keysha Kebaya. Pesanan Anda sudah kami terima dan menunggu pembayaran.
      </p>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FAF8F5;border:1px solid #E6E0D8;margin-bottom:20px;">
        <tr>
          <td style="padding:12px 14px;font-size:12px;color:#5E5650;">No. Pesanan</td>
          <td align="right" style="padding:12px 14px;font-size:12px;font-weight:600;color:#262220;">${escapeHtml(orderNumber)}</td>
        </tr>
        <tr>
          <td style="padding:0 14px 12px;font-size:12px;color:#5E5650;">Metode Pembayaran</td>
          <td align="right" style="padding:0 14px 12px;font-size:12px;font-weight:600;color:#262220;">${escapeHtml(formatPaymentLabel(paymentMethod))}</td>
        </tr>
      </table>

      <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#262220;">Rincian Pesanan</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        ${itemsRows}
        <tr>
          <td style="padding:8px 0 4px;font-size:12px;color:#9E958C;">Subtotal</td>
          <td align="right" style="padding:8px 0 4px;font-size:12px;color:#262220;">${formatRupiah(subtotal)}</td>
        </tr>
        ${
          discountAmount > 0
            ? `<tr>
                <td style="padding:4px 0;font-size:12px;color:#9E958C;">Diskon</td>
                <td align="right" style="padding:4px 0;font-size:12px;color:#3B5E4A;">- ${formatRupiah(discountAmount)}</td>
              </tr>`
            : ""
        }
        <tr>
          <td style="padding:4px 0 8px;font-size:12px;color:#9E958C;">Ongkos Kirim</td>
          <td align="right" style="padding:4px 0 8px;font-size:12px;color:#262220;">${formatRupiah(shippingCost)}</td>
        </tr>
        <tr>
          <td style="padding:10px 0 0;border-top:1px solid #E6E0D8;font-size:14px;font-weight:600;color:#262220;">Total Pembayaran</td>
          <td align="right" style="padding:10px 0 0;border-top:1px solid #E6E0D8;font-size:14px;font-weight:600;color:#262220;">${formatRupiah(totalAmount)}</td>
        </tr>
      </table>

      ${renderButton(payUrl, "Bayar Sekarang")}
    `,
  });

  await resend.emails.send({
    from: getFromAddress(),
    to,
    subject: `Menunggu Pembayaran — Pesanan #${orderNumber}`,
    html,
  });
}

export async function sendPaymentSuccessEmail({
  to,
  customerName,
  orderId,
  orderNumber,
  totalAmount,
  paymentMethod,
}: {
  to: string;
  customerName: string;
  orderId: string;
  orderNumber: string;
  totalAmount: number;
  paymentMethod?: string | null;
}) {
  const resend = getResendClient();
  if (!resend || !to) return;

  const detailUrl = `${getAppUrl()}/pesanan/${orderId}`;
  const html = renderEmailLayout({
    title: `Pembayaran Berhasil — #${orderNumber}`,
    preheader: `Pembayaran sebesar ${formatRupiah(totalAmount)} telah kami terima. Pesananmu sedang kami siapkan.`,
    contentHtml: `
      <div style="background-color:#EFF4F0;color:#3B5E4A;padding:12px 14px;font-size:13px;font-weight:600;margin-bottom:20px;">
        Pembayaran Berhasil Diterima
      </div>
      <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#5E5650;">
        Halo ${escapeHtml(customerName)}, pembayaran Anda telah kami verifikasi. Saat ini pesanan Anda sedang kami siapkan dengan penuh ketelitian.
      </p>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FAF8F5;border:1px solid #E6E0D8;">
        <tr>
          <td style="padding:12px 14px;font-size:12px;color:#5E5650;">No. Pesanan</td>
          <td align="right" style="padding:12px 14px;font-size:12px;font-weight:600;color:#262220;">${escapeHtml(orderNumber)}</td>
        </tr>
        <tr>
          <td style="padding:0 14px 12px;font-size:12px;color:#5E5650;">Metode Pembayaran</td>
          <td align="right" style="padding:0 14px 12px;font-size:12px;font-weight:600;color:#262220;">${escapeHtml(formatPaymentLabel(paymentMethod))}</td>
        </tr>
        <tr>
          <td style="padding:0 14px 12px;font-size:12px;color:#5E5650;">Total Dibayar</td>
          <td align="right" style="padding:0 14px 12px;font-size:13px;font-weight:600;color:#262220;">${formatRupiah(totalAmount)}</td>
        </tr>
      </table>

      ${renderButton(detailUrl, "Lihat Detail Pesanan")}
    `,
  });

  await resend.emails.send({
    from: getFromAddress(),
    to,
    subject: `Pembayaran Berhasil — Pesanan #${orderNumber}`,
    html,
  });
}

export async function sendOrderShippedEmail({
  to,
  customerName,
  orderId,
  orderNumber,
  statusLabel = "Pesanan Dikirim",
  shippingCourier,
  shippingService,
  trackingNumber,
}: {
  to: string;
  customerName: string;
  orderId: string;
  orderNumber: string;
  statusLabel?: string;
  shippingCourier?: string | null;
  shippingService?: string | null;
  trackingNumber?: string | null;
}) {
  const resend = getResendClient();
  if (!resend || !to) return;

  const detailUrl = `${getAppUrl()}/pesanan/${orderId}`;
  const { courierLabel, serviceLabel } = formatCourierLabel(
    shippingCourier,
    shippingService
  );
  const courierDisplay = [courierLabel, serviceLabel].filter(Boolean).join(" ");

  const html = renderEmailLayout({
    title: `${statusLabel} — #${orderNumber}`,
    preheader: `Update pengiriman untuk pesanan #${orderNumber}.`,
    contentHtml: `
      <div style="background-color:#EDF2F6;color:#3A546A;padding:12px 14px;font-size:13px;font-weight:600;margin-bottom:20px;">
        ${escapeHtml(statusLabel)}
      </div>
      <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#5E5650;">
        Halo ${escapeHtml(customerName)}, ada pembaruan status pengiriman untuk pesanan Anda di Keysha Kebaya.
      </p>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FAF8F5;border:1px solid #E6E0D8;">
        <tr>
          <td style="padding:12px 14px;font-size:12px;color:#5E5650;">No. Pesanan</td>
          <td align="right" style="padding:12px 14px;font-size:12px;font-weight:600;color:#262220;">${escapeHtml(orderNumber)}</td>
        </tr>
        ${
          courierDisplay
            ? `<tr>
                <td style="padding:0 14px 12px;font-size:12px;color:#5E5650;">Kurir</td>
                <td align="right" style="padding:0 14px 12px;font-size:12px;font-weight:600;color:#262220;">${escapeHtml(courierDisplay)}</td>
              </tr>`
            : ""
        }
        ${
          trackingNumber
            ? `<tr>
                <td style="padding:0 14px 12px;font-size:12px;color:#5E5650;">No. Resi</td>
                <td align="right" style="padding:0 14px 12px;font-size:12px;font-weight:600;font-family:monospace;color:#262220;">${escapeHtml(trackingNumber)}</td>
              </tr>`
            : ""
        }
      </table>

      ${renderButton(detailUrl, "Lacak Pesanan")}
    `,
  });

  await resend.emails.send({
    from: getFromAddress(),
    to,
    subject: `${statusLabel} — Pesanan #${orderNumber}`,
    html,
  });
}
