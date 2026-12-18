# Entity Relationship Diagram

Penamaan tabel dan kolom: bahasa Indonesia, snake_case. Tabel asli dari riset: `pengguna`, `kategori_aset`, `aset_it`, `laporan_aset`. Tabel tambahan dijelaskan di bagian 2.

## 1. ERD

```mermaid
erDiagram
  pengguna ||--o{ aset_it : "dicatat oleh"
  kategori_aset ||--o{ aset_it : mengelompokkan
  lokasi_aset |o--o{ aset_it : menempatkan
  pengguna ||--o{ laporan_aset : mencetak
  aset_it ||--o{ peminjaman_aset : dipinjam
  pengguna ||--o{ peminjaman_aset : mengajukan
  peminjaman_aset ||--o{ persetujuan_peminjaman : diputuskan
  pengguna ||--o{ persetujuan_peminjaman : memutuskan
  pengguna ||--o{ komentar_aset : menulis
  aset_it |o--o{ komentar_aset : dikomentari
  peminjaman_aset |o--o{ komentar_aset : dikomentari
  aset_it ||--o{ pemeliharaan_aset : dirawat
  pengguna ||--o{ pemeliharaan_aset : mencatat
  aset_it ||--o{ riwayat_aset : berubah
  pengguna ||--o{ riwayat_aset : melakukan

  pengguna {
    int id_pengguna PK
    varchar nama_pengguna
    varchar username UK
    varchar password
    enum role "admin, kepala_cabang"
    boolean aktif
    datetime created_at
    datetime updated_at
    datetime deleted_at
  }
  kategori_aset {
    int id_kategori PK
    varchar kode_kategori UK
    varchar nama_kategori
    text keterangan
  }
  lokasi_aset {
    int id_lokasi PK
    varchar cabang
    varchar gedung
    varchar lantai
    varchar ruangan
    text keterangan
  }
  aset_it {
    int id_aset PK
    int id_kategori FK
    int id_pengguna FK
    int id_lokasi FK "nullable"
    varchar kode_aset UK
    varchar nama_aset
    varchar merek
    varchar model
    varchar nomor_seri
    text spesifikasi
    enum kondisi "layak, tidak_layak"
    text keterangan_kondisi
    varchar lokasi
    varchar penanggung_jawab
    date tanggal_pembelian
    decimal nilai_beli
    decimal nilai_jual
    int masa_aset "bulan"
    enum status_aset "tersedia, dipinjam, pemeliharaan, nonaktif"
    date tanggal_input
    datetime created_at
    datetime updated_at
    datetime deleted_at
  }
  peminjaman_aset {
    int id_peminjaman PK
    int id_aset FK
    int id_pengguna FK "pengaju (admin)"
    varchar nama_peminjam
    text tujuan
    date tanggal_pinjam
    date tanggal_rencana_kembali
    date tanggal_kembali
    enum kondisi_kembali "layak, tidak_layak"
    text keterangan_kembali
    enum status "DRAFT, PENDING, APPROVED, REJECTED, REVISION_REQUESTED, CANCELLED"
    datetime created_at
    datetime updated_at
  }
  persetujuan_peminjaman {
    int id_persetujuan PK
    int id_peminjaman FK
    int id_pengguna FK "kepala cabang"
    enum keputusan "APPROVED, REJECTED, REVISION_REQUESTED"
    text komentar
    datetime created_at
  }
  komentar_aset {
    int id_komentar PK
    int id_pengguna FK
    int id_aset FK "nullable"
    int id_peminjaman FK "nullable"
    text isi
    datetime created_at
  }
  pemeliharaan_aset {
    int id_pemeliharaan PK
    int id_aset FK
    int id_pengguna FK
    date tanggal_laporan
    date tanggal_selesai
    text deskripsi
    decimal biaya
    enum status "dilaporkan, diproses, selesai, dibatalkan"
    datetime created_at
    datetime updated_at
  }
  riwayat_aset {
    int id_riwayat PK
    int id_aset FK
    int id_pengguna FK
    varchar jenis_aktivitas
    json data_lama
    json data_baru
    datetime created_at
  }
  laporan_aset {
    int id_laporan PK
    int id_pengguna FK
    varchar judul_laporan
    varchar filter_info
    datetime tanggal_cetak
  }
```

## 2. Kamus Tabel Tambahan
| Tabel | Tujuan | Kebutuhan |
|-------|--------|-----------|
| `lokasi_aset` | Master lokasi terstruktur | FR-07 |
| `peminjaman_aset` | Transaksi peminjaman | FR-09 |
| `persetujuan_peminjaman` | Riwayat keputusan, hanya ditambah (append-only) | FR-10, BR-08 |
| `komentar_aset` | Komentar pada aset atau peminjaman (salah satu terisi) | FR-11 |
| `pemeliharaan_aset` | Catatan kerusakan dan perbaikan | FR-12 |
| `riwayat_aset` | Jejak perubahan dan penugasan aset | FR-08, FR-13 |

## 3. Aturan Integritas
- `persetujuan_peminjaman` dan `riwayat_aset`: tanpa UPDATE/DELETE di aplikasi (append-only).
- `komentar_aset`: CHECK minimal satu dari `id_aset` atau `id_peminjaman` terisi (CHECK ditegakkan MySQL ≥ 8.0.16; server lokal memakai 9.3).
- Foreign key memakai `ON DELETE RESTRICT`; aset dan pengguna yang punya transaksi memakai soft delete (`deleted_at`).
- Satu peminjaman aktif per aset ditegakkan di service dalam transaksi dengan penguncian baris aset (`SELECT ... FOR UPDATE`).
- Indeks: `aset_it(kode_aset)` unik, `(id_kategori)`, `(kondisi)`, `(status_aset)`, `peminjaman_aset(status)`, `(id_aset, status)`, `persetujuan_peminjaman(id_peminjaman)`.

## 4. Catatan
- Kolom `lokasi` (teks) dipertahankan dari riset; `id_lokasi` opsional untuk master lokasi.
- Diputuskan di Phase 3: tabel `log_audit` ditambahkan (id_log, id_pengguna nullable, aksi, entitas, id_entitas, detail JSON, alamat_ip, created_at; append-only). Lihat `database-design.md`.
