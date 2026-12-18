# Rencana Proyek — Manajemen Aset IT

Referensi utama: *PERANCANGAN WEB MANAJEMEN ASET IT PADA BANK PANIN* (Bab 2.9, Cabang Gading Serpong Tangerang).

## 1. Gambaran Umum
Aplikasi web untuk mengelola aset IT: inventaris, kondisi, lokasi, peminjaman, persetujuan, komentar, pemeliharaan, dan pelaporan. Satu proyek Next.js fullstack (modular monolith) dengan MySQL.

## 2. Tujuan
1. Pengelolaan data aset IT terkomputerisasi, terstruktur, dan akurat.
2. Peminjaman aset yang wajib disetujui Kepala Cabang dan tercatat permanen.
3. Laporan aset yang bisa dicari, difilter, dicetak, dan diekspor PDF.
4. Kepala Cabang dapat memantau dan memberi komentar atas aset.

## 3. Ruang Lingkup
**Termasuk:** autentikasi, dashboard, pengguna, kategori, aset, lokasi, penugasan, peminjaman, persetujuan, komentar, pemeliharaan, riwayat aset, laporan, pengaturan.
**Tidak termasuk (v1):** notifikasi email/WA, upload foto aset, barcode/QR, integrasi sistem eksternal, multi-cabang penuh (data satu cabang; kolom cabang disiapkan di lokasi).

## 4. Pembaruan terhadap Dokumen Riset
| # | Perubahan | Alasan |
|---|-----------|--------|
| 1 | `kondisi` menjadi ENUM `layak`/`tidak_layak` + `keterangan_kondisi` | Catatan revisi no. 2 |
| 2 | Tabel `komentar_aset` | Catatan revisi no. 1 |
| 3 | Kolom `nilai_beli`, `nilai_jual`, `masa_aset`, `tanggal_pembelian` | Catatan revisi no. 4, 5 |
| 4 | Tabel `peminjaman_aset`, `persetujuan_peminjaman` | Catatan revisi no. 6 |
| 5 | Kolom `lokasi` tetap (keterangan teks); tabel `lokasi_aset` untuk master lokasi | Catatan revisi no. 3, prompt |
| 6 | `status_aset` (operasional) terpisah dari `kondisi` (fisik) | Prompt 6.6 |
| 7 | Tabel `riwayat_aset` (juga mencatat penugasan) & `pemeliharaan_aset` | Prompt 6.8, 6.12, 6.13 |
| 8 | Kepala Cabang dapat menyetujui/menolak/meminta revisi | Catatan revisi no. 6 |

## 5. Asumsi (keputusan bisnis belum dikonfirmasi — ubah bila perlu)
- A1. Revisi peminjaman dapat dikirim ulang tanpa batas jumlah.
- A2. Admin boleh membatalkan (CANCELLED) peminjaman berstatus DRAFT/PENDING/REVISION_REQUESTED miliknya.
- A3. `masa_aset` disimpan dalam bulan (integer).
- A4. `nilai_jual` diinput manual (estimasi), tidak dihitung otomatis.
- A5. Satu aset hanya boleh punya satu peminjaman aktif (APPROVED & belum dikembalikan) pada satu waktu.
- A6. Hanya aset berkondisi `layak` yang bisa dipinjam.
- A7. Hapus aset yang punya riwayat transaksi = soft delete (`deleted_at`); riwayat dan persetujuan tidak pernah dihapus.

## 6. Roadmap
| Fase | Isi | Keluaran |
|------|-----|----------|
| 1 | Perencanaan | docs/project-plan, requirements, business-process |
| 2 | Analisis & desain | system-design, architecture, erd (Mermaid) |
| 3 | Desain database | database-design, migrasi SQL (db/migrations), seed SQL (db/seeds) |
| 4 | Fondasi proyek | Next.js, Tailwind, shadcn, mysql2 (query SQL mentah), runner migrasi, layout, README |
| 5 | Auth & RBAC | Auth.js, login/logout, middleware, tes akses |
| 6 | Data master | Pengguna, kategori, lokasi, aset |
| 7 | Operasi aset | Penugasan, peminjaman, pengembalian, pemeliharaan, riwayat |
| 8 | Persetujuan & komentar | Approval center, transaksi aman |
| 9 | Dashboard & laporan | Statistik, grafik, PDF, cetak |
| 10 | Tes, dokumen, deployment | Tes, security review, build produksi |

Progres dicatat di `docs/project-progress.md`.
