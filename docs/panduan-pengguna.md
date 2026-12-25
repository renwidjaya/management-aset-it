# Panduan Pengguna

Aplikasi punya dua peran. Menu yang tampil menyesuaikan peran Anda.

| | Admin | Kepala Cabang |
|---|---|---|
| Dashboard, melihat aset, peminjaman, pemeliharaan, riwayat, laporan | ✔ | ✔ |
| Mengelola aset, kategori, lokasi, pengguna | ✔ | ✘ |
| Mengajukan/mengubah/membatalkan peminjaman, mencatat pengembalian | ✔ | ✘ |
| Melaporkan dan memproses pemeliharaan, menugaskan penanggung jawab | ✔ | ✘ |
| **Menyetujui, menolak, meminta revisi peminjaman** | ✘ | ✔ |
| Berkomentar, mencetak laporan, mengganti kata sandi sendiri | ✔ | ✔ |

## Masuk dan keamanan akun
- Masuk dengan username dan kata sandi dari Admin. Setelah 5 kali salah, akun dikunci 15 menit.
- Ganti kata sandi awal di **Pengaturan** (minimal 10 karakter, ada huruf dan angka). Keluar lewat tombol **Keluar** di kanan atas.
- Lupa kata sandi: minta Admin menggantinya di menu Pengguna.

## Alur peminjaman aset
1. **Admin** membuka *Peminjaman → Buat Peminjaman*, memilih aset (hanya yang **Tersedia** dan **Layak**), mengisi peminjam, tujuan, tanggal pinjam, dan rencana kembali. Tersimpan sebagai **Draft**.
2. Admin memeriksa lalu menekan **Kirim Pengajuan** → status **Menunggu Persetujuan**. Pengajuan tidak dapat diubah selama menunggu (hanya bisa dibatalkan).
3. **Kepala Cabang** membuka *Persetujuan*, menekan **Tinjau**, lalu memilih:
   - **Setujui** → status Disetujui, aset menjadi **Dipinjam**.
   - **Minta Revisi** (komentar wajib) → Admin memperbaiki dan mengirim ulang.
   - **Tolak** (komentar wajib) → selesai; aset tidak berubah.
4. Saat aset kembali, **Admin** menekan **Catat Pengembalian**, mengisi tanggal dan kondisi. Bila kembali *Tidak Layak*, keterangan wajib dan kondisi aset ikut diperbarui. Aset kembali **Tersedia**.

Peminjaman yang melewati tanggal rencana kembali ditandai **Terlambat** di daftar dan dashboard.

## Pemeliharaan
*Pemeliharaan → Laporkan Pemeliharaan* (hanya aset Tersedia) → status aset menjadi **Pemeliharaan**. Lanjutkan dengan **Mulai Proses**, lalu **Selesaikan** (tanggal, biaya, kondisi setelah perbaikan) atau **Batalkan**; aset kembali Tersedia dan dapat dilaporkan lagi bila rusak kembali.

## Aset, penugasan, dan riwayat
- Tambah/ubah aset di menu *Manajemen Aset*. Kode aset harus unik. Kondisi *Tidak Layak* wajib disertai keterangan.
- Tombol **Tugaskan** pada detail aset mengganti penanggung jawab dan mencatatnya di riwayat.
- Aset yang sedang dipinjam atau dipelihara tidak dapat dihapus. Aset yang dihapus disembunyikan, riwayatnya tetap tersimpan.
- Detail aset memuat **Riwayat aset** (siapa mengubah apa dan kapan) dan **Komentar**. Komentar dan keputusan tidak dapat diubah atau dihapus. Pengecualian: Kepala Cabang dapat menghapus baris di daftar **Keputusan terbaru** (halaman Persetujuan); baris itu hanya disembunyikan dari daftar, catatannya tetap tersimpan di detail peminjaman dan log audit.

## Laporan
*Laporan* menyediakan 8 jenis. Pilih jenis, atur filter (kata kunci, tanggal, kategori, status, kondisi), klik **Terapkan**, lalu **Cetak** atau **Unduh PDF**. Setiap cetak/unduh dicatat. Laporan memuat maksimal 5.000 baris; persempit filter bila ada peringatan data terpotong.

## Pesan yang sering muncul
| Pesan | Artinya |
|---|---|
| "Aset sedang dipinjam / dalam pemeliharaan / nonaktif" | Status aset tidak mengizinkan tindakan itu; selesaikan proses yang berjalan dahulu. |
| "Pengajuan ini sudah diputuskan…" | Keputusan sudah diberikan (mungkin oleh sesi lain); muat ulang halaman. |
| "Harus tersisa minimal satu Admin aktif" | Tidak boleh menghapus/menonaktifkan Admin terakhir. |
| "Terlalu banyak percobaan gagal" | Tunggu 15 menit, atau minta Admin mengatur ulang kata sandi. |
