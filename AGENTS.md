<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Aturan Slicing Keysha Kebaya (Next.js App Router + Tailwind v4 + Supabase)

- **Design System**: Selalu gunakan token warna, font (`CS Beguile` via `font-serif` & `Inter`), type scale (Display 24px, H1 20px, H2 16px, H3 14px, Base 12px, Caption 10px, Label 8px), dan **sharp corners (0px, tanpa rounded)** dari `src/app/globals.css`. Jangan hardcode warna hex.
- **Reuse Komponen**: Gunakan `Header.tsx`, `BottomNav.tsx`, `ProductCard.tsx`, `ProductCardSkeleton.tsx` yang sudah ada. Jangan buat duplikat.
- **Data Dinamis Supabase**:
  - Server Component: `createClient()` dari `src/lib/supabase/server.ts`.
  - Tipe data: wajib impor dari `src/types/database.ts` (`Product`, `Banner`, `Category`, dll.).
  - Helper harga: `formatRupiah` dari `src/lib/utils.ts`.
  - Kolom `products.images` bertipe `text[]` (JSON array URL Supabase Storage).
- **Modular & Anti-Blocking Route**:
  - Pecah UI kompleks ke komponen kecil di `src/components/storefront/` yang menerima `props`.
  - Bungkus komponen async yang melakukan fetch Supabase dengan `<Suspense fallback={...}>` agar aman di Next.js 16.
- **Mobile-first**: Container `max-w-md mx-auto`, beri padding bawah `pb-20` jika menampilkan `BottomNav` atau sticky bottom bar.

