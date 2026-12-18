# Manajemen Aset IT

Sistem informasi manajemen aset IT berbasis web (Next.js fullstack + MySQL, query SQL mentah tanpa ORM).
Referensi desain: *Perancangan Web Manajemen Aset IT pada Bank Panin Cabang Gading Serpong*.

## Fitur
- **Aset:** inventaris (kategori, lokasi, kondisi, status), penugasan penanggung jawab, riwayat perubahan, komentar.
- **Peminjaman:** Draft → kirim → persetujuan Kepala Cabang (setuju / tolak / revisi) → pengembalian, dengan komentar dan riwayat keputusan permanen.
- **Pemeliharaan:** laporan kerusakan, proses, biaya, penyelesaian.
- **Dashboard** dari data nyata dan **8 laporan** (layar, cetak, PDF) dengan filter; pencetakan tercatat.
- **Keamanan:** 2 peran (`admin`, `kepala_cabang`), RBAC di server, kunci percobaan login, audit log, tabel riwayat append-only.

Panduan: [pengguna](docs/panduan-pengguna.md) · [deployment](docs/deployment.md) · [keamanan](docs/security-review.md) · [pengujian](docs/testing.md) · [progres](docs/project-progress.md)

## Teknologi
Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind CSS 4 · mysql2 (SQL mentah) · Auth.js v5 · Zod · React Hook Form · PDFKit · Vitest

## Prasyarat
- Node.js ≥ 20, Yarn 1.x
- MySQL 8+ (dikembangkan dengan 9.3)

## Menjalankan di lokal
```bash
yarn install

# 1. Buat database (sekali saja) di MySQL:
#    CREATE DATABASE db_management_aset_it CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 2. Konfigurasi
cp .env.example .env        # lalu isi DATABASE_URL dengan user & password MySQL Anda

# 3. Skema dan data referensi
yarn db:migrate
yarn db:seed

# 3b. Autentikasi: isi di .env -> AUTH_SECRET (openssl rand -base64 32) dan SEED_ADMIN_* / SEED_KEPALA_*
yarn db:seed-akun           # membuat akun admin & kepala cabang (password di-hash bcrypt)

# 4. Jalankan
yarn dev                    # http://localhost:3000
```
Catatan: migrasi membuat *trigger*. Bila binary log MySQL aktif dan user bukan `root`, jalankan migrasi dengan `root` atau lihat `docs/database-design.md` bagian Catatan Operasional.

## Perintah
| Perintah | Fungsi |
|----------|--------|
| `yarn dev` / `build` / `start` | Development / build produksi / jalankan produksi |
| `yarn verifikasi` | typecheck + lint + test + build sekaligus |
| `yarn typecheck` | Cek tipe TypeScript |
| `yarn lint` | ESLint |
| `yarn format` | Prettier |
| `yarn test` | Tes unit (Vitest); tes integrasi otomatis dilewati tanpa `TEST_DATABASE_URL` |
| `yarn test:integrasi` | Tes integrasi ke MySQL nyata. Set `TEST_DATABASE_URL` ke database KHUSUS uji (sudah dimigrasi), jangan ke database development |
| `yarn db:seed-akun` | Buat akun awal dari variabel `SEED_*` di `.env` (tidak menimpa akun yang sudah ada) |
| `yarn db:migrate` | Jalankan migrasi SQL baru (`db/migrations`) |
| `yarn db:seed` | Jalankan seed idempotent (`db/seeds`) |
| `yarn db:status` | Lihat status migrasi |

Cek kesehatan: `GET /api/v1/health` → 200 bila aplikasi dapat terhubung ke MySQL, 503 bila tidak.

## Struktur
```
db/migrations, db/seeds   skema dan data awal (SQL)
scripts/db.ts             runner migrasi/seed
src/app                   halaman & route handler (/api/v1)
src/components            ui (primitif), shared (DataTable, dll.), layouts
src/features              tipe, komponen, dan parser filter per fitur (aset, peminjaman, laporan, ...)
src/server                repositories (SQL), services (aturan bisnis), actions, permissions, pdf
src/lib                   config (env), db (mysql2), utils, auth
docs/                     rencana, desain, database, progres
tests/                    tes Vitest (unit + integration/)
```

## Keamanan singkat
- Permintaan `POST/PUT/PATCH/DELETE` ke `/api/v1/*` dari origin lain ditolak (`src/proxy.ts`); header CSP/HSTS/XFO di `next.config.ts`.
- Tes struktural (`tests/keamanan-struktur.test.ts`) menggagalkan build tes bila ada halaman/route/action tanpa pemeriksaan izin, atau SQL yang menyisipkan teks tak ditinjau.
- Ringkasan temuan dan risiko sisa: [docs/security-review.md](docs/security-review.md).

## Aturan akses data
- Semua query SQL berada di `src/server/repositories`; nilai dari pengguna hanya lewat placeholder `?`.
- Aturan bisnis di `src/server/services`; operasi multi-tabel memakai `denganTransaksi()` (`src/lib/db`).
- Otorisasi dicek di server pada setiap action / route handler, bukan hanya lewat menu.
- **Setiap `page.tsx` wajib memanggil `wajibIzinHalaman("...")`** (dan setiap action/route handler memanggil `wajibIzin("...")`) dari `src/server/permissions`. Layout dan page dirender paralel di App Router, jadi pemeriksaan di layout atau `proxy.ts` saja tidak cukup; keduanya hanya lapisan pertama.
- Peran dan status aktif pengguna dibaca ulang dari database pada setiap request (`ambilSesi`), bukan dipercaya dari cookie.

## Endpoint REST (Phase 6)
Semua di `/api/v1`, respons `{ sukses, data | error }`, butuh sesi login; izin dicek di server.

| Sumber daya | Metode | Izin |
|---|---|---|
| `pengguna`, `pengguna/{id}` | GET, POST, PUT, DELETE | admin saja |
| `kategori-aset`, `lokasi-aset` (+ `/{id}`) | GET: semua peran; POST/PUT/DELETE: admin | |
| `aset`, `aset/{id}` | GET: semua peran; POST/PUT/DELETE: admin | |
| `aset/{id}/riwayat` | GET | admin, kepala_cabang |

Aturan penting: tidak bisa mengubah peran, menonaktifkan, atau menghapus akun sendiri; harus tersisa minimal satu Admin aktif; kategori/lokasi yang masih dipakai aset tidak bisa dihapus; aset berstatus dipinjam tidak bisa dihapus; penghapusan pengguna dan aset adalah soft delete; setiap pembuatan/perubahan/penghapusan aset dicatat di `riwayat_aset` (append-only). Status `dipinjam`/`pemeliharaan` hanya berubah lewat proses peminjaman/pemeliharaan (Phase 7), bukan form aset.

### Operasi aset (Phase 7)
| Sumber daya | Metode | Izin |
|---|---|---|
| `peminjaman`, `peminjaman/{id}` | GET: semua peran; POST, PUT: admin | |
| `peminjaman/{id}/kirim`, `/batalkan`, `/pengembalian` | POST | admin |
| `pemeliharaan`, `pemeliharaan/{id}` | GET: semua peran; POST: admin | |
| `pemeliharaan/{id}/proses`, `/selesai`, `/batalkan` | POST | admin |
| `aset/{id}/penugasan` | POST | admin |

Aturan: peminjaman dibuat sebagai Draft, hanya untuk aset Tersedia dan Layak; hanya Draft/Perlu Revisi yang bisa diubah dan dikirim (menjadi PENDING); satu aset hanya punya satu pengajuan PENDING dan satu peminjaman aktif (dijaga juga oleh UNIQUE di database). Pengembalian hanya untuk peminjaman APPROVED: aset kembali Tersedia, dan bila kembali Tidak Layak kondisi aset ikut diperbarui. Laporan pemeliharaan hanya untuk aset Tersedia, mengubah status aset menjadi Pemeliharaan, dan mengembalikannya ke Tersedia saat selesai atau dibatalkan. Penugasan mengganti penanggung jawab dan dicatat di riwayat aset. Setiap perubahan status aset tercatat di `riwayat_aset` dan `log_audit`.

### Persetujuan & komentar (Phase 8)
| Sumber daya | Metode | Izin |
|---|---|---|
| `persetujuan` | GET (menunggu + keputusan terbaru) | kepala_cabang |
| `peminjaman/{id}/keputusan` | POST `{ keputusan, komentar? }` | kepala_cabang |
| `peminjaman/{id}/persetujuan` | GET riwayat keputusan | semua peran |
| `peminjaman/{id}/komentar`, `aset/{id}/komentar` | GET semua peran; POST admin & kepala_cabang | |

Aturan: hanya Kepala Cabang yang memutuskan (BR-03), dan hanya untuk pengajuan PENDING; baris peminjaman dikunci sehingga dua keputusan bersamaan tidak mungkin sama-sama berhasil (BR-08). Setuju hanya sah bila aset masih Tersedia dan Layak (BR-07); setelah itu status peminjaman APPROVED dan aset Dipinjam (BR-04). Tolak dan minta revisi wajib berkomentar (BR-09, juga dijaga CHECK di database) dan tidak mengubah aset (BR-05). Revisi diperbaiki Admin lalu dikirim ulang menjadi PENDING (BR-06). Keputusan dan komentar tidak dapat diubah atau dihapus (BR-11).

### Profil
`POST /api/v1/profil/password` `{ passwordLama, passwordBaru, konfirmasi }` (semua peran): wajib kata sandi lama, maksimal 5 percobaan salah per 15 menit.

### Dashboard & laporan (Phase 9)
| Sumber daya | Metode | Izin |
|---|---|---|
| `dashboard` | GET ringkasan, distribusi kategori, aktivitas terbaru | semua peran |
| `laporan/{jenis}` | GET data laporan (JSON) | semua peran |
| `laporan/{jenis}/pdf` | GET unduh PDF (dicatat di `laporan_aset`) | semua peran |

`{jenis}`: `inventaris`, `kategori`, `kondisi`, `lokasi`, `penugasan`, `peminjaman`, `persetujuan`, `pemeliharaan`. Filter lewat query string: `q`, `dari`, `sampai`, `kategori`, `status`, `kondisi`; hanya filter yang berlaku untuk jenis itu yang dipakai, dan nilai tidak sah diabaikan (tidak pernah masuk ke SQL mentah). Laporan dibatasi 5.000 baris (ditandai bila terpotong). Halaman laporan memakai satu sumber data untuk tampilan, cetak (`window.print`, gaya cetak di `globals.css`), dan PDF (PDFKit, `serverExternalPackages` di `next.config.ts`). Dashboard menghitung semua angka dari database pada setiap permintaan.

## Status
Lihat `docs/project-progress.md`.
