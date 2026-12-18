# Spesifikasi Kebutuhan

## 1. Peran
- **admin** — pengelola aset (operasional).
- **kepala_cabang** — pemantau dan pemberi persetujuan.

## 2. Matriks Hak Akses
| Fitur | Admin | Kepala Cabang |
|-------|:----:|:----:|
| Login / logout | ✔ | ✔ |
| Dashboard | ✔ | ✔ |
| Kelola pengguna | ✔ | ✘ |
| Kelola kategori aset | ✔ | ✘ |
| Kelola lokasi aset | ✔ | ✘ |
| Kelola aset (CRUD) | ✔ | ✘ |
| Lihat, cari, filter aset & detail | ✔ | ✔ |
| Penugasan aset | ✔ | ✘ |
| Buat / ubah / kirim / batalkan peminjaman | ✔ | ✘ |
| Lihat peminjaman | ✔ | ✔ |
| Setujui / tolak / minta revisi | ✘ | ✔ |
| Komentar | ✔ | ✔ |
| Pemeliharaan | ✔ (kelola) | ✔ (lihat) |
| Riwayat aset | ✔ | ✔ |
| Laporan: lihat, cetak, PDF | ✔ | ✔ |
| Pengaturan (profil & ganti password sendiri) | ✔ | ✔ |

Semua pemeriksaan dilakukan di server (service/action/route handler), bukan hanya menyembunyikan menu.

## 3. Kebutuhan Fungsional
- **FR-01 Autentikasi:** login username+password, logout, sesi, pesan gagal login generik, akun nonaktif ditolak.
- **FR-02 Dashboard:** total aset, total kategori, aset layak, aset tidak layak, aset dipinjam, persetujuan pending, distribusi per kategori, statistik kondisi, aktivitas terbaru — dari data DB.
- **FR-03 Pengguna:** daftar, tambah, ubah, hapus (soft), set peran, aktif/nonaktif. Admin tidak dapat menghapus/menonaktifkan dirinya sendiri; minimal satu admin aktif.
- **FR-04 Kategori:** CRUD (kode unik, nama, keterangan). Tidak dapat dihapus jika masih dipakai aset.
- **FR-05 Aset:** kode (unik), nama, kategori, merek, model, nomor seri, spesifikasi, kondisi, keterangan kondisi, lokasi, penanggung jawab, tanggal pembelian, nilai beli, nilai jual, masa aset, tanggal input; cari, filter (kategori, kondisi, status, lokasi), paginasi, detail.
- **FR-06 Kondisi:** `layak` / `tidak_layak`; keterangan wajib bila tidak layak.
- **FR-07 Lokasi:** master lokasi (cabang, gedung, lantai, ruangan, keterangan); aset menyimpan keterangan lokasi teks asli.
- **FR-08 Penugasan:** catat penanggung jawab, tanggal, catatan; riwayat penugasan.
- **FR-09 Peminjaman:** pilih aset, peminjam, tujuan, tanggal pinjam, rencana kembali, tanggal kembali aktual, kondisi kembali, status, riwayat.
- **FR-10 Persetujuan:** daftar pending, detail, setujui, tolak, minta revisi, komentar, riwayat keputusan, waktu, identitas approver. Keputusan tidak pernah ditimpa.
- **FR-11 Komentar:** pada aset atau peminjaman; berisi pengguna, target, isi, waktu.
- **FR-12 Pemeliharaan:** laporan kerusakan, tanggal, deskripsi, biaya, status, riwayat.
- **FR-13 Riwayat aset:** pelaku, aset, jenis aktivitas, data lama/baru, waktu.
- **FR-14 Laporan:** inventaris, kategori, kondisi, lokasi, penugasan, peminjaman, persetujuan, pemeliharaan; cari, filter tanggal, cetak, PDF; pencatatan ke `laporan_aset`.
- **FR-15 Pengaturan:** profil dan ganti password.

## 4. Kebutuhan Non-Fungsional
- NFR-01 Keamanan: hash password (bcrypt/argon2), sesi aman, RBAC server-side, validasi Zod di semua input, audit log, tanpa kebocoran error internal.
- NFR-02 Integritas: foreign key, transaksi SQL (`BEGIN`/`COMMIT`, `SELECT ... FOR UPDATE`) untuk persetujuan, pencegahan persetujuan ganda/bersamaan.
- NFR-03 Kinerja: daftar berpaginasi di server; indeks pada kolom cari/filter.
- NFR-04 Responsif: desktop dan tablet/ponsel.
- NFR-05 Maintainability: feature-based, service + repository, TypeScript strict.
- NFR-06 Portabilitas: konfigurasi via env, migrasi SQL ber-versi, tanpa dependensi vendor hosting.
- NFR-07 Bahasa: antarmuka dan nama tabel/kolom berbahasa Indonesia.

## 5. Aturan Bisnis
- BR-01 Kondisi `tidak_layak` mewajibkan `keterangan_kondisi`.
- BR-02 Kode aset, kode kategori, username unik.
- BR-03 Hanya Kepala Cabang yang dapat memutuskan persetujuan; Admin tidak.
- BR-04 Aset ditandai `dipinjam` hanya setelah APPROVED.
- BR-05 Ditolak → aset tidak berubah.
- BR-06 Revisi diminta → Admin memperbaiki dan mengirim ulang (kembali PENDING).
- BR-07 Persetujuan hanya sah bila aset berstatus `tersedia` dan kondisi `layak` saat diputuskan.
- BR-08 Satu keputusan per pengajuan PENDING; keputusan lama tetap tersimpan.
- BR-09 Komentar wajib untuk tolak dan minta revisi.
- BR-10 Tanggal rencana kembali ≥ tanggal pinjam.
- BR-11 Data transaksi/persetujuan/riwayat tidak dihapus.
- BR-12 Status operasional aset: `tersedia`, `dipinjam`, `pemeliharaan`, `nonaktif`.

## 6. Kebutuhan yang Belum Pasti
Lihat asumsi A1–A7 di `project-plan.md`.
