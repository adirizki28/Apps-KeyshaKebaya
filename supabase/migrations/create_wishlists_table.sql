-- Membuat tabel wishlists untuk menyimpan produk favorit pelanggan
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint wishlists_user_product_unique unique (user_id, product_id)
);

-- Index untuk mempercepat query daftar wishlist per user
create index if not exists wishlists_user_id_idx on public.wishlists (user_id);

-- Aktifkan Row Level Security (RLS)
alter table public.wishlists enable row level security;

-- Policy: user hanya bisa melihat wishlist miliknya sendiri
drop policy if exists "Users can view own wishlists" on public.wishlists;
create policy "Users can view own wishlists"
  on public.wishlists
  for select
  using (auth.uid() = user_id);

-- Policy: user hanya bisa menambah wishlist miliknya sendiri
drop policy if exists "Users can insert own wishlists" on public.wishlists;
create policy "Users can insert own wishlists"
  on public.wishlists
  for insert
  with check (auth.uid() = user_id);

-- Policy: user hanya bisa menghapus wishlist miliknya sendiri
drop policy if exists "Users can delete own wishlists" on public.wishlists;
create policy "Users can delete own wishlists"
  on public.wishlists
  for delete
  using (auth.uid() = user_id);
