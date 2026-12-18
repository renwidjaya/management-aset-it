# Pengujian

## Ringkasan
| Lapisan | Perintah | Isi | Butuh DB |
|---|---|---|---|
| Statis | `yarn typecheck`, `yarn lint` | TypeScript strict, ESLint (React Compiler rules) | tidak |
| Unit | `yarn test` | validasi Zod, aturan izin, diff aset, filter laporan, generator PDF, pemeriksaan Origin, **tes struktural keamanan** | tidak |
| Integrasi | `yarn test:integrasi` | service + repository + SQL terhadap MySQL nyata: autentikasi, master data, peminjaman, pemeliharaan, penugasan, persetujuan (termasuk keputusan bersamaan), dashboard, laporan, ganti sandi | ya |
| Build | `yarn build` | build produksi Next.js (termasuk typecheck) | tidak (env dummy cukup) |
| Semua | `yarn verifikasi` | typecheck + lint + test + build | tidak |

Tes integrasi **dilewati otomatis** tanpa `TEST_DATABASE_URL`.

## Menjalankan tes integrasi dengan aman
Tes integrasi **menulis data** ke database. Gunakan database KHUSUS uji, jangan database development/produksi:
```sql
CREATE DATABASE db_uji_aset CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
```bash
export DATABASE_URL="mysql://USER:SANDI@127.0.0.1:3306/db_uji_aset"
yarn db:migrate && yarn db:seed
TEST_DATABASE_URL="$DATABASE_URL" yarn test:integrasi
```
Tes memakai awalan acak pada data buatannya sehingga dapat diulang pada database yang sama; tabel append-only (riwayat, audit) memang tidak bisa dibersihkan, jadi buang dan buat ulang database uji bila ingin kosong.

## Hasil verifikasi terakhir (Phase 10)
- Unit: 88 lulus. Integrasi: 62 lulus (MySQL 9.3 terpisah).
- Build produksi bersih; `yarn audit`: 0 kerentanan.
- Uji HTTP pada build produksi (dua peran): redirect/401/403/404/409/422, header keamanan, Origin lintas situs ditolak, PDF terunduh valid, log tanpa kredensial.
- Uji Chrome headless: login lewat form → dashboard → form aset (validasi klien) → laporan → pengaturan → dialog kategori; **nol** pelanggaran CSP/galat konsol; cetak laporan ke PDF memuat judul dan tabel tanpa sidebar.

## Cakupan terhadap kebutuhan
| FR | Fitur | Bukti utama |
|---|---|---|
| 01 | Autentikasi | `auth.integration`, `validasi-auth`, uji HTTP & Chrome |
| 02 | Dashboard | `laporan.integration` (angka = hitungan SQL) |
| 03 | Pengguna | `master-data.integration` (admin terakhir, diri sendiri, soft delete) |
| 04–07 | Kategori, aset, kondisi, lokasi | `master-data.integration`, `master-data`, `operasi-aset` |
| 08 | Penugasan | `operasi-aset.integration`, `laporan.integration` |
| 09 | Peminjaman | `operasi-aset.integration` |
| 10 | Persetujuan | `persetujuan.integration` (BR-03…BR-09, konkurensi, trigger) |
| 11 | Komentar | `persetujuan.integration` |
| 12 | Pemeliharaan | `operasi-aset.integration` |
| 13 | Riwayat aset | `master-data`, `operasi-aset`, `persetujuan` integration |
| 14 | Laporan | `laporan.test`, `laporan.integration`, PDF + cetak diperiksa visual |
| 15 | Pengaturan | `profil.integration` |

## Yang belum terotomatisasi
Pengujian browser end-to-end otomatis (Playwright) belum ada di repositori; pemeriksaan Chrome pada Phase 10 dilakukan manual
dengan skrip sementara. Disarankan menambahkannya bila aplikasi akan terus dikembangkan.
