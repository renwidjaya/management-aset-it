# Arsitektur

## 1. Gaya
Modular monolith: satu aplikasi Next.js (App Router, TypeScript) untuk frontend dan backend, dipisah berdasarkan tanggung jawab dan fitur.

## 2. Diagram Arsitektur

```mermaid
flowchart TB
  Browser[Browser]
  subgraph Next[Aplikasi Next.js]
    MW[proxy.ts: cek cookie sesi & rute]
    subgraph UI[Lapisan Presentasi]
      RSC[Server Components / pages]
      CC[Client Components: form, tabel interaktif]
    end
    subgraph API[Lapisan Masuk]
      SA[Server Actions]
      RH[Route Handlers /api/v1]
    end
    subgraph Domain[Lapisan Domain]
      PERM[permissions: matriks peran]
      VAL[Zod schemas]
      SVC[Services: aturan bisnis & transaksi]
    end
    subgraph Data[Lapisan Data]
      REPO[Repositories]
      PRISMA[mysql2: pool + query SQL mentah]
    end
  end
  DB[(MySQL db_manajemen_aset_it)]
  Browser --> MW --> RSC
  Browser --> CC --> SA
  Browser --> RH
  RSC --> SVC
  SA --> VAL --> SVC
  RH --> VAL
  SA --> PERM
  RH --> PERM
  SVC --> REPO --> PRISMA --> DB
```

## 3. Tanggung Jawab Lapisan
| Lapisan | Lokasi | Aturan |
|---------|--------|--------|
| Halaman | `src/app` | Tipis; ambil data lewat service, render komponen |
| Komponen fitur | `src/features/<fitur>` | UI, skema form, tipe; tanpa akses DB |
| Entry server | `src/server/actions`, `src/app/api/v1` | Autentikasi → otorisasi → validasi → panggil service → format respons |
| Service | `src/server/services` | Aturan bisnis, transaksi, riwayat; tidak tahu HTTP/React |
| Repository | `src/server/repositories` | Satu-satunya tempat query SQL mentah (selalu parameterized `?`, tanpa penyambungan string) |
| Permission | `src/server/permissions` | Fungsi `can(role, aksi)` terpusat |
| Util | `src/lib` | auth, db, validasi, helper |

## 4. Aliran Permintaan (tulis)
1. `proxy.ts` menolak request tanpa cookie sesi (lapis pertama saja).
2. Entry server membaca sesi dari server dan memanggil `requirePermission(aksi)`.
3. Input divalidasi dengan Zod (skema yang sama dipakai form klien dan server).
4. Service menjalankan aturan bisnis dalam transaksi (`withTransaction` di `src/lib/db`: `getConnection` → `beginTransaction` → commit/rollback) bila menyentuh banyak tabel.
5. Service menulis `riwayat_aset` atau audit.
6. Entry server mengembalikan respons seragam dan memanggil `revalidatePath`.

## 5. Respons dan Error
```json
{ "sukses": true, "data": {}, "meta": { "halaman": 1, "perHalaman": 10, "total": 0 } }
{ "sukses": false, "error": { "kode": "VALIDASI_GAGAL", "pesan": "...", "detail": [] } }
```
Kelas error terpusat: `ValidasiError`, `TidakTerautentikasiError` (401), `DilarangError` (403), `TidakDitemukanError` (404), `KonflikError` (409). Error tak terduga dicatat di server dan dikembalikan sebagai pesan generik.

## 6. Keamanan
- Auth.js v5 (`next-auth@5.0.0-beta.32`, Credentials, sesi JWT di cookie httpOnly, masa berlaku 8 jam). Cookie hanya membawa id pengguna; peran dan status aktif dibaca ulang dari DB di setiap request (`ambilSesi`).
- Tiga lapis pertahanan: (1) `src/proxy.ts` menolak request tanpa cookie sesi, (2) setiap `page.tsx` memanggil `wajibIzinHalaman`, (3) setiap action/route handler memanggil `wajibIzin`. Matriks izin ada di `src/server/permissions/matriks.ts`.
- Hash password dengan bcrypt (cost 12); password baru min 10 karakter, ada huruf dan angka, maks 72 byte.
- Pembatasan login: 5 gagal per username (hash) atau 20 gagal per IP dalam 15 menit → 429. Dihitung dari `log_audit`, direset oleh login berhasil. Pesan gagal seragam dan ada hash palsu untuk menyamakan waktu respons (cegah enumerasi username).
- Keterbatasan yang diketahui: JWT stateless, jadi cookie yang dicuri sebelum logout tetap dapat dipakai sampai kedaluwarsa (maks 8 jam) selama akun masih aktif. Menonaktifkan akun langsung memutus semua sesinya. Bila perlu pencabutan per-sesi, tambahkan kolom `versi_sesi` di `pengguna`.
- Pembatasan per IP bergantung pada header `x-forwarded-for`; hanya andal bila aplikasi berada di balik reverse proxy tepercaya.
- Variabel rahasia hanya di `.env`; `.env.example` tanpa nilai nyata.
- Header keamanan di `next.config.ts`.

## 7. Konkurensi Persetujuan
Keputusan dijalankan dalam satu transaksi: kunci baris peminjaman dan aset, pastikan status masih PENDING, aset `tersedia` dan `layak`, lalu tulis keputusan, ubah status peminjaman, ubah status aset, dan tulis riwayat. Gagal salah satu = rollback seluruhnya. Permintaan kedua yang bersamaan menerima `KonflikError`.

## 8. Struktur Folder
Mengikuti struktur pada prompt master: `src/app`, `src/components`, `src/features`, `src/server`, `src/lib`, `db` (migrasi dan seed SQL), `scripts` (runner migrasi), `docs`, `tests`. Rute: `/login`, `/dashboard`, `/aset`, `/kategori-aset`, `/lokasi-aset`, `/peminjaman`, `/persetujuan`, `/pemeliharaan`, `/laporan`, `/pengguna`, `/pengaturan`.

## 9. Teknologi Pendukung
mysql2 (tanpa ORM) + file migrasi SQL ber-versi, shadcn/ui + Tailwind, React Hook Form + Zod, pembuatan PDF di server (pustaka ringan, dipilih di Phase 9), Vitest untuk tes unit/integrasi.
