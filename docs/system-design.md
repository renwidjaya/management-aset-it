# Desain Sistem

Diagram disesuaikan dengan dokumen riset dan diperluas dengan peminjaman, persetujuan, komentar, dan pemeliharaan.

## 1. Use Case

### 1.1 Admin
```mermaid
flowchart LR
  A((Admin))
  A --- UC1[Login / Logout]
  A --- UC2[Dashboard]
  A --- UC3[Kelola Pengguna]
  A --- UC4[Kelola Kategori Aset]
  A --- UC5[Kelola Lokasi Aset]
  A --- UC6[Kelola Data Aset]
  A --- UC7[Penugasan Aset]
  A --- UC8[Kelola Peminjaman]
  A --- UC9[Kelola Pemeliharaan]
  A --- UC10[Komentar]
  A --- UC11[Laporan Aset IT]
  UC6 -.extend.-> UCS[Pencarian dan Filter]
  UC11 -.extend.-> UCP[Cetak / PDF]
  UC8 -.include.-> UCK[Kirim untuk Persetujuan]
```

### 1.2 Kepala Cabang
```mermaid
flowchart LR
  K((Kepala Cabang))
  K --- U1[Login / Logout]
  K --- U2[Dashboard]
  K --- U3[Melihat Data Aset]
  K --- U4[Persetujuan Peminjaman]
  K --- U5[Komentar]
  K --- U6[Laporan Aset IT]
  U3 -.extend.-> US[Pencarian dan Filter]
  U6 -.extend.-> UP[Cetak / PDF]
  U4 -.include.-> UA[Setujui / Tolak / Minta Revisi]
  U4 -.include.-> UR[Riwayat Persetujuan]
```

## 2. Activity Diagram

### 2.1 Login
```mermaid
flowchart TD
  S((Mulai)) --> A[Buka halaman login]
  A --> B[Isi username dan password]
  B --> C[Klik Login]
  C --> D{Valid dan akun aktif?}
  D -- ya --> E[Buat sesi, tampilkan Dashboard]
  D -- tidak --> F[Pesan login gagal]
  E --> Z((Selesai))
  F --> Z
```

### 2.2 Kelola Aset (Admin)
```mermaid
flowchart TD
  S((Mulai)) --> A[Pilih menu Aset]
  A --> B[Lihat daftar]
  B --> C{Aksi}
  C -- cari/filter --> B
  C -- tambah/ubah --> D[Isi form]
  D --> E{Valid? tidak layak harus ada keterangan}
  E -- tidak --> D
  E -- ya --> F[Simpan dan catat riwayat]
  C -- hapus --> G[Konfirmasi]
  G --> H[Hapus / soft delete dan catat riwayat]
  F --> I[Tampilkan data terbaru]
  H --> I
  I --> Z((Selesai))
```

### 2.3 Peminjaman dan Persetujuan
Lihat `business-process.md` bagian 1.

### 2.4 Laporan
```mermaid
flowchart TD
  S((Mulai)) --> A[Pilih menu Laporan]
  A --> B[Pilih jenis dan filter]
  B --> C[Sistem ambil data dari DB]
  C --> D[Tampilkan laporan]
  D --> E{Cetak / PDF?}
  E -- ya --> F[Pratinjau, catat ke laporan_aset, hasilkan file]
  E -- tidak --> Z((Selesai))
  F --> Z
```

## 3. Sequence Diagram

### 3.1 Login
```mermaid
sequenceDiagram
  actor U as Pengguna
  participant P as Halaman Login
  participant A as Auth.js
  participant R as PenggunaRepository
  participant D as MySQL
  U->>P: username, password
  P->>A: signIn(credentials)
  A->>R: cariByUsername
  R->>D: SELECT pengguna
  D-->>R: baris
  A->>A: bandingkan hash, cek aktif
  alt valid
    A-->>P: sesi dibuat
    P-->>U: redirect /dashboard
  else tidak valid
    A-->>P: galat generik
    P-->>U: pesan gagal login
  end
```

### 3.2 Pengajuan Peminjaman
```mermaid
sequenceDiagram
  actor Ad as Admin
  participant UI as Form Peminjaman
  participant SA as Server Action
  participant S as PeminjamanService
  participant D as MySQL
  Ad->>UI: isi form, kirim
  UI->>SA: data
  SA->>SA: sesi, izin peminjaman.buat, validasi Zod
  SA->>S: ajukan(data, admin)
  S->>D: cek aset tersedia dan layak
  S->>D: INSERT peminjaman_aset (PENDING)
  S->>D: INSERT riwayat_aset
  S-->>SA: peminjaman
  SA-->>UI: sukses, revalidate
```

### 3.3 Keputusan Persetujuan
```mermaid
sequenceDiagram
  actor K as Kepala Cabang
  participant SA as Server Action
  participant S as PersetujuanService
  participant D as MySQL
  K->>SA: setujui(id, komentar)
  SA->>SA: sesi, izin persetujuan.putuskan (hanya kepala_cabang)
  SA->>S: putuskan(id, APPROVED, komentar)
  S->>D: BEGIN
  S->>D: kunci peminjaman dan aset
  alt status bukan PENDING / aset tidak tersedia
    S->>D: ROLLBACK
    S-->>SA: KonflikError
  else valid
    S->>D: INSERT persetujuan_peminjaman
    S->>D: UPDATE peminjaman status APPROVED
    S->>D: UPDATE aset status dipinjam
    S->>D: INSERT riwayat_aset
    S->>D: COMMIT
    S-->>SA: sukses
  end
  SA-->>K: hasil
```

## 4. Class Diagram (domain)
```mermaid
classDiagram
  class Pengguna { +id; +nama; +username; +role; +aktif }
  class KategoriAset { +id; +kode; +nama }
  class LokasiAset { +id; +cabang; +gedung; +lantai; +ruangan }
  class AsetIT { +id; +kode; +nama; +kondisi; +statusAset; +nilaiBeli; +nilaiJual; +masaAset }
  class PeminjamanAset { +id; +status; +tanggalPinjam; +tanggalRencanaKembali; +tanggalKembali }
  class PersetujuanPeminjaman { +id; +keputusan; +komentar; +waktu }
  class KomentarAset { +id; +isi; +waktu }
  class PemeliharaanAset { +id; +deskripsi; +biaya; +status }
  class RiwayatAset { +id; +jenisAktivitas; +dataLama; +dataBaru }
  class LaporanAset { +id; +judul; +filterInfo; +tanggalCetak }
  KategoriAset "1" --> "0..*" AsetIT
  LokasiAset "0..1" --> "0..*" AsetIT
  Pengguna "1" --> "0..*" AsetIT : mencatat
  AsetIT "1" --> "0..*" PeminjamanAset
  Pengguna "1" --> "0..*" PeminjamanAset : mengajukan
  PeminjamanAset "1" --> "0..*" PersetujuanPeminjaman
  Pengguna "1" --> "0..*" PersetujuanPeminjaman : memutuskan
  Pengguna "1" --> "0..*" KomentarAset
  AsetIT "0..1" --> "0..*" KomentarAset
  PeminjamanAset "0..1" --> "0..*" KomentarAset
  AsetIT "1" --> "0..*" PemeliharaanAset
  AsetIT "1" --> "0..*" RiwayatAset
  Pengguna "1" --> "0..*" LaporanAset : mencetak
```
Operasi domain (login, tambahAset, cariFilter, cetakLaporan, dst. dari class diagram riset) diimplementasikan di service layer, bukan di entity.

## 5. Diagram Status Peminjaman
```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> PENDING: Admin kirim
  PENDING --> APPROVED: Kepala Cabang setuju
  PENDING --> REJECTED: Kepala Cabang tolak
  PENDING --> REVISION_REQUESTED: minta revisi
  REVISION_REQUESTED --> PENDING: Admin kirim ulang
  DRAFT --> CANCELLED
  PENDING --> CANCELLED
  REVISION_REQUESTED --> CANCELLED
  APPROVED --> [*]
  REJECTED --> [*]
  CANCELLED --> [*]
```

## 6. Status Operasional Aset
`tersedia → dipinjam` (APPROVED) `→ tersedia` (dikembalikan layak) atau `pemeliharaan` (dikembalikan tidak layak / ada kerusakan) `→ tersedia` (selesai). `nonaktif` diset manual oleh Admin.

## 7. Matriks Peran dan Izin
Lihat `requirements.md` bagian 2. Kunci izin di kode, mis. `aset.kelola`, `peminjaman.kelola`, `persetujuan.putuskan`, `laporan.lihat`, `pengguna.kelola`, `komentar.tulis`.
