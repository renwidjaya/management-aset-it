# Progres Proyek

- [x] Phase 1 — Perencanaan (project-plan, requirements, business-process)
- [x] Phase 2 — Analisis & desain (system-design, architecture, erd)
- [x] Phase 3 — Desain database (SQL mentah; skema belum dijalankan ke MySQL, menunggu Anda)
- [x] Phase 4 — Fondasi proyek (typecheck, lint, 8 tes, build produksi, dan smoke test server lolos; uji ke MySQL asli menunggu `.env` dan `yarn db:migrate` dari pengguna)
- [x] Phase 5 — Auth & RBAC (46 tes lolos termasuk 7 integrasi ke MySQL uji terpisah; uji end-to-end lewat server nyata lolos; belum diuji ke database development Anda)
- [x] Phase 6 — Data master: pengguna, kategori, lokasi, aset + riwayat aset (50 tes unit + 17 integrasi ke MySQL uji terpisah lolos; typecheck, lint, build bersih; uji HTTP end-to-end admin vs kepala_cabang lolos; belum diuji ke database development Anda)
- [x] Phase 7 — Operasi aset: peminjaman (draft/kirim/batal/pengembalian), pemeliharaan, penugasan, riwayat (61 tes unit + 27 integrasi ke MySQL uji terpisah lolos; typecheck, lint, build bersih; uji HTTP admin vs kepala_cabang lolos; belum diuji ke database development Anda). Keputusan setuju/tolak/revisi baru di Phase 8, jadi status aset menjadi Dipinjam baru terjadi setelah Phase 8
- [x] Phase 8 — Persetujuan & komentar: keputusan Kepala Cabang (setuju/tolak/revisi), riwayat keputusan, komentar aset dan peminjaman (66 tes unit + 35 integrasi ke MySQL uji terpisah lolos, termasuk keputusan bersamaan dan trigger append-only; typecheck, lint, build bersih; uji HTTP admin vs kepala_cabang lolos; belum diuji ke database development Anda)
- [x] Phase 9 — Dashboard & laporan: dashboard dari data nyata (8 kartu, distribusi kategori, kondisi, status, aktivitas), 8 jenis laporan dengan filter, cetak, dan PDF server-side, pencatatan ke laporan_aset (75 tes unit + 57 integrasi ke MySQL uji terpisah lolos; typecheck, lint, build bersih; uji HTTP dan pemeriksaan visual PDF lolos; belum diuji ke database development Anda)
- [x] Phase 10 — Tes, dokumentasi, deployment: tinjauan keamanan + perbaikan (CSRF Origin, CSP/HSTS, kredensial di kode, ganti kata sandi), halaman Pengaturan, tes struktural keamanan, panduan deployment/pengujian/pengguna (88 tes unit + 62 integrasi lolos; typecheck, lint, build bersih; `yarn audit` 0 kerentanan; uji HTTP dan Chrome headless lolos; belum diuji di database development Anda maupun server produksi)

## Catatan
- Keputusan: tanpa Prisma/ORM, semua akses data memakai query SQL mentah (mysql2).
- Database lokal: `db_management_aset_it` sudah dibuat pengguna; migrasi dijalankan pengguna sendiri lewat `yarn db:migrate` (saya tidak menyentuh database ini).
- Asumsi bisnis A1–A7 belum dikonfirmasi (lihat project-plan.md).

## Status akhir
Seluruh 10 fase selesai. Yang masih menunggu **Anda**: menjalankan `yarn db:migrate && yarn db:seed && yarn db:seed-akun` di database `db_management_aset_it`
(semua pengujian memakai MySQL terpisah), memeriksa aplikasi dengan data Anda, mengonfirmasi asumsi A1–A7, dan mengganti kata sandi MySQL bila kode yang sempat memuat
contoh kredensial pernah dibagikan (lihat docs/security-review.md temuan #1).

## Penyempurnaan tampilan (setelah Phase 10)

- Tema terang/gelap (tombol di header dan halaman login; pilihan tersimpan, mengikuti pengaturan perangkat bila belum memilih, tanpa berkedip saat dimuat; cetak selalu terang).
- Notifikasi baru (animasi masuk/keluar, bilah waktu, bisa ditutup) di layout akar sehingga juga tampil di halaman login.
- Bunyi notifikasi disintesis dengan Web Audio (tanpa berkas audio): "ting" dua nada saat sukses, "dung-dung" lembut saat gagal; bisa dimatikan; konteks audio dibuka pada interaksi pertama agar tidak diblokir Safari/iOS.
- Halaman login baru (panel merek beranimasi, sapaan sesuai jam, tampil/sembunyi kata sandi, getar saat gagal, animasi berhasil masuk).
- Logo orisinal (`components/layouts/logo.tsx`, `public/images/*.svg`), font Plus Jakarta Sans lokal, animasi halaman/kartu/batang/angka, kerangka pemuatan, empty state bergambar. Menghormati `prefers-reduced-motion`.


## Data contoh (pengembangan)

- `yarn db:setup` = migrasi + seed referensi + akun admin/kepala cabang + data contoh. Idempotent.
- Data contoh ada di `db/contoh/` (terpisah dari `db/seeds`, ditolak bila `NODE_ENV=production`): 3 lokasi, 10 aset, 5 peminjaman (aktif, selesai, 2 menunggu persetujuan, ditolak), 2 pemeliharaan, riwayat, dan 1 komentar.
- `AUTH_SECRET` wajib ada di `.env`; tanpa itu halaman login menampilkan error `MissingSecret`.

## Responsif ponsel/tablet

- Bilah navigasi bawah (ponsel) + drawer "Menu"; header memakai lambang di ponsel.
- Tabel menjadi kartu bertumpuk di bawah 768 px (DOM tunggal, tanpa menggandakan dialog).
- Dialog menjadi lembar yang naik dari bawah di ponsel; tombol bertumpuk penuh.
- Input/tombol membesar di layar sentuh (`pointer-coarse`), font input 16 px agar iOS/iPad tidak zoom otomatis.
- Semua grid satu kolom memakai `grid-cols-1` (kolom `minmax(0,1fr)`) agar isi lebar tidak mendorong halaman melebar.
- Diuji di 360, 390, dan 768 px: tanpa overflow horizontal.

## Lonceng notifikasi

- `GET /api/v1/notifikasi` (izin `dashboard.lihat`): Kepala Cabang = pengajuan menunggu keputusan; Admin = keputusan terbaru atas pengajuan. Lencana angka hanya untuk Kepala Cabang (belum ada status "dibaca").
- `LoncengNotifikasi` di header: panel dropdown (desktop) / kartu di bawah header (ponsel); tutup dengan klik di luar, Esc, atau memilih item.

## Select dan pemilih tanggal kustom

- `Select` (src/components/ui/select.tsx): pengganti `<select>` dengan tampilan sendiri; kolom cari muncul otomatis bila pilihan lebih dari 7 (atau `cari`). Dipakai persis seperti `<select>` (children `<option>`, `name`, `defaultValue`/`value`, `register()` react-hook-form).
- `InputTanggal` (src/components/ui/input-tanggal.tsx): kalender bahasa Indonesia (minggu mulai Senin, pilih bulan/tahun, tombol Hari ini/Hapus, navigasi keyboard), nilai `YYYY-MM-DD`. Mendukung `min`/`max`.
- Keduanya menyimpan nilai di `<input>` tersembunyi sehingga kompatibel dengan form biasa (GET/POST) dan react-hook-form; panel memakai Popover API (tidak terpotong dialog) dan tampil di bagian atas layar pada ponsel.

## Input rupiah dan laporan pemeliharaan berulang

- `InputRupiah` (src/components/ui/input-rupiah.tsx): tampil 1.000.000,50 (titik ribuan, koma desimal, maks 2 desimal), nilai terkirim "1000000.5". Dipakai di Nilai beli, Estimasi nilai jual, dan Biaya.
- Laporan pemeliharaan tetap hanya untuk aset berstatus Tersedia (aset dipinjam dikembalikan dulu). Setelah pemeliharaan selesai/dibatalkan, aset kembali Tersedia sehingga dapat dilaporkan lagi bila rusak kembali.
- `Select` mendukung lencana status berwarna per pilihan lewat atribut `data-badge` / `data-nada` pada `<option>`.
