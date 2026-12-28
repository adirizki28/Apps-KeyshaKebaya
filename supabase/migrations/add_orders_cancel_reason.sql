-- Tambahkan kolom cancel_reason ke tabel orders untuk menyimpan alasan pembatalan pesanan
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS cancel_reason text;
