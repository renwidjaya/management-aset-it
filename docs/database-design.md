# Desain Database

- Database: `db_management_aset_it` (MySQL 9.3, InnoDB, utf8mb4 / utf8mb4_unicode_ci)
- Akses data: **query SQL mentah** lewat `mysql2` (tanpa ORM / Prisma). Semua query memakai placeholder `?`.
- Skema: `db/migrations/001_skema_awal.sql`. Data referensi: `db/seeds/001_data_referensi.sql`.
- Penamaan: tabel dan kolom berbahasa Indonesia, snake_case. Diagram: lihat `erd.md`.

## 1. Daftar Tabel (11)
| Tabel | Asal | Jenis |
|-------|------|-------|
| `pengguna` | riset | master (soft delete) |
| `kategori_aset` | riset | master |
| `aset_it` | riset (diperluas) | master (soft delete) |
| `laporan_aset` | riset | log pencetakan laporan |
| `lokasi_aset` | tambahan | master |
| `peminjaman_aset` | tambahan | transaksi |
| `persetujuan_peminjaman` | tambahan | append-only |
| `komentar_aset` | tambahan | transaksi |
| `pemeliharaan_aset` | tambahan | transaksi |
| `riwayat_aset` | tambahan | append-only |
| `log_audit` | tambahan | append-only |

Kolom asli riset tetap dipertahankan (`id_aset`, `id_kategori`, `id_pengguna`, `kode_aset`, `nama_aset`, `merek`, `spesifikasi`, `kondisi`, `lokasi`, `penanggung_jawab`, `tanggal_input`). Kolom tambahan: `model`, `nomor_seri`, `keterangan_kondisi`, `tanggal_pembelian`, `nilai_beli`, `nilai_jual`, `masa_aset`, `status_aset`, `id_lokasi`, `created_at`, `updated_at`, `deleted_at`.

## 2. Aturan yang Ditegakkan di Database
| Aturan | Mekanisme |
|--------|-----------|
| BR-01 tidak layak wajib keterangan | CHECK `ck_aset_ket_kondisi` |
| BR-02 kode/username unik | UNIQUE `uq_aset_kode`, `uq_kategori_kode`, `uq_pengguna_username` |
| BR-09 tolak/revisi wajib komentar | CHECK `ck_persetujuan_komentar` |
| BR-10 tanggal kembali ≥ pinjam | CHECK `ck_peminjaman_tanggal`, `ck_peminjaman_kembali` |
| BR-08/BR-11 riwayat tak boleh diubah | Trigger `BEFORE UPDATE/DELETE` pada `persetujuan_peminjaman`, `riwayat_aset`, `log_audit` ; migrasi 002: `persetujuan_peminjaman` hanya boleh diubah untuk mengisi `disembunyikan_pada/oleh` (sekali, dari NULL) |
| A5 satu peminjaman aktif per aset | Kolom virtual `aset_aktif` + UNIQUE `uq_peminjaman_aset_aktif` |
| Integritas referensial | FK `ON DELETE RESTRICT` di seluruh relasi |
| Nilai tidak negatif | CHECK pada nilai beli/jual, biaya, masa aset |

Aturan yang tidak bisa dicek lewat constraint tetap di service (dalam transaksi): hanya Kepala Cabang yang memutuskan, aset harus `tersedia` dan `layak` saat disetujui, transisi status peminjaman, sinkronisasi `status_aset`.

## 3. Pola Transaksi (query mentah)
Persetujuan peminjaman, urutan dalam satu koneksi:
```sql
START TRANSACTION;
SELECT id_peminjaman, id_aset, status FROM peminjaman_aset WHERE id_peminjaman = ? FOR UPDATE;
SELECT id_aset, kondisi, status_aset FROM aset_it WHERE id_aset = ? AND deleted_at IS NULL FOR UPDATE;
-- service memeriksa: status = 'PENDING', status_aset = 'tersedia', kondisi = 'layak'
INSERT INTO persetujuan_peminjaman (id_peminjaman, id_pengguna, keputusan, komentar) VALUES (?, ?, 'APPROVED', ?);
UPDATE peminjaman_aset SET status = 'APPROVED' WHERE id_peminjaman = ? AND status = 'PENDING';
UPDATE aset_it SET status_aset = 'dipinjam' WHERE id_aset = ?;
INSERT INTO riwayat_aset (id_aset, id_pengguna, jenis_aktivitas, data_lama, data_baru) VALUES (?, ?, 'peminjaman_disetujui', ?, ?);
COMMIT;  -- ROLLBACK bila ada kegagalan
```
Jika `UPDATE ... WHERE status = 'PENDING'` mempengaruhi 0 baris → keputusan sudah diambil pihak lain → `KonflikError`.

## 4. Catatan Operasional
- Soft delete: filter `deleted_at IS NULL` di setiap query daftar/detail aset dan pengguna (dipusatkan di repository). `username` tetap terpakai setelah pengguna dihapus-lunak.
- `kondisi_kembali`/`kondisi`: ENUM `layak`, `tidak_layak`.
- `masa_aset` dalam bulan; uang memakai `DECIMAL(15,2)`.
- Trigger dan binary log: server lokal mengaktifkan binary log (terlihat dari file `binlog.*`). Membuat trigger sebagai user non-`root` memerlukan `SET GLOBAL log_bin_trust_function_creators = 1;` (dijalankan oleh root sekali) atau memakai `root` saat migrasi. Ini hanya berlaku saat membuat trigger, bukan saat aplikasi berjalan.
- Migrasi ber-versi: file `NNN_nama.sql` dijalankan berurutan oleh runner (Phase 4) dan dicatat di tabel `schema_migrasi` (dibuat runner, bukan di migrasi 001).
- Kolom `password` berisi hash bcrypt; seed akun awal dibuat skrip Phase 5 dari variabel lingkungan.

## 5. Menjalankan Manual (opsional, oleh Anda)
```bash
mysql -u root -p db_management_aset_it < db/migrations/001_skema_awal.sql
mysql -u root -p db_management_aset_it < db/seeds/001_data_referensi.sql
```
Cek hasil:
```sql
USE db_management_aset_it;
SHOW TABLES;
```
Perintah di atas belum saya jalankan ke database Anda.

## 6. Perbedaan dari Rencana Awal
Prisma (schema.prisma, migrasi Prisma, `prisma/seed.ts`) diganti SQL mentah atas keputusan pemilik proyek. Efeknya: tidak ada type-safety otomatis dari ORM, jadi tipe baris ditulis manual di `src/types`, dan query diuji lewat tes integrasi.
