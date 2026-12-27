-- Tambahkan kolom profil toko opsional ke tabel store_settings (id = 1)
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS whatsapp_number text,
  ADD COLUMN IF NOT EXISTS store_email text,
  ADD COLUMN IF NOT EXISTS is_open boolean NOT NULL DEFAULT true;
