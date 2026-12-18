# Proses Bisnis

## 1. Alur Peminjaman dan Persetujuan

```mermaid
flowchart TD
  A[Admin buka menu Peminjaman] --> B[Buat pengajuan: aset, peminjam, tujuan, tanggal]
  B --> C{Validasi sistem}
  C -- gagal --> B
  C -- valid --> D[Simpan status PENDING]
  D --> E[Kepala Cabang menerima di Persetujuan]
  E --> F{Keputusan}
  F -- Setujui --> G[Transaksi: cek aset tersedia & layak]
  G -- tidak --> H[Gagal, tetap PENDING, pesan ke Kepala Cabang]
  G -- ya --> I[APPROVED, aset status dipinjam, catat keputusan & riwayat]
  F -- Tolak + komentar --> J[REJECTED, aset tidak berubah]
  F -- Revisi + komentar --> K[REVISION_REQUESTED]
  K --> L[Admin perbaiki & kirim ulang]
  L --> D
  I --> M[Admin catat pengembalian + kondisi kembali]
  M --> N[Aset tersedia / pemeliharaan bila tidak layak]
```

## 2. Status Persetujuan
`DRAFT → PENDING → APPROVED | REJECTED | REVISION_REQUESTED → (PENDING lagi) ; CANCELLED` dari DRAFT/PENDING/REVISION_REQUESTED.

| Dari | Ke | Aktor |
|------|----|-------|
| DRAFT | PENDING | Admin (kirim) |
| DRAFT/PENDING/REVISION_REQUESTED | CANCELLED | Admin |
| PENDING | APPROVED / REJECTED / REVISION_REQUESTED | Kepala Cabang |
| REVISION_REQUESTED | PENDING | Admin (kirim ulang) |

APPROVED dan REJECTED final.

## 3. Pengembalian
1. Admin membuka peminjaman APPROVED.
2. Mengisi tanggal kembali aktual dan kondisi kembali.
3. Sistem (transaksi): menutup peminjaman, mengubah status aset ke `tersedia`; bila kondisi kembali `tidak_layak` → ubah kondisi aset + keterangan dan status `pemeliharaan`; catat riwayat.

## 4. Pengelolaan Aset
Admin tambah/ubah/hapus aset → validasi → simpan → catat `riwayat_aset` (nilai lama/baru). Kepala Cabang dapat melihat dan berkomentar.

## 5. Pemeliharaan
Admin mencatat kerusakan → aset status `pemeliharaan` → selesai → status kembali `tersedia` (bila layak) → riwayat.

## 6. Laporan
Pilih jenis laporan + filter → sistem ambil data DB → tampil → cetak / PDF → catat ke `laporan_aset` (pengguna, judul, filter, waktu).

## 7. Autentikasi
Login → validasi → sesi (peran dibaca dari server) → dashboard; gagal → pesan generik. Logout → sesi diakhiri → halaman login.
