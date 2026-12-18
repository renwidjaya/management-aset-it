# Tinjauan Keamanan (Phase 10)

Tinjauan dilakukan terhadap seluruh kode aplikasi dengan: pembacaan kode, tes struktural otomatis
(`tests/keamanan-struktur.test.ts`), uji HTTP pada build produksi dengan dua peran, uji di Chrome sungguhan,
dan `yarn audit`. Ini **bukan** pengujian penetrasi independen.

## 1. Temuan dan perbaikan di Phase 10
| # | Tingkat | Temuan | Tindakan |
|---|---|---|---|
| 1 | Tinggi | Pesan validasi `DATABASE_URL` di `src/lib/config/env.ts` memuat URL contoh dengan **kata sandi yang tampak asli**. Akan ikut ter-commit dan tampil pada pesan galat. | Diganti placeholder. **Bila kode itu pernah dibagikan/di-commit, ganti kata sandi MySQL tersebut.** Tes struktural kini mendeteksi pola kredensial di kode. |
| 2 | Sedang | REST berautentikasi cookie tidak memeriksa asal permintaan (CSRF berlapis tunggal: hanya `SameSite=Lax`). | `proxy.ts` menolak (403) permintaan POST/PUT/PATCH/DELETE ke `/api/v1/*` bila `Origin` tidak sama dengan `Host`/`X-Forwarded-Host`; termasuk login. |
| 3 | Rendah | Header keamanan belum memuat CSP, HSTS, COOP. | Ditambahkan di `next.config.ts` (HSTS hanya produksi). Diverifikasi di Chrome: login, hidrasi, form, dialog berjalan tanpa pelanggaran CSP. |
| 4 | Rendah | Menu Pengaturan menuju halaman yang belum ada; pengguna tidak bisa mengganti kata sandi. | Halaman `/pengaturan` + `POST /api/v1/profil/password`: wajib kata sandi lama, kebijakan sandi sama, maks 5 percobaan salah/15 menit, tercatat di `log_audit`. |
| 5 | Fungsional | Cetak laporan menyembunyikan judul laporan (aturan cetak global menyembunyikan elemen `<header>`). | Diganti `<div>`; diverifikasi dengan mesin cetak Chrome. |

## 2. Kontrol yang diverifikasi
- **Autentikasi:** bcrypt cost 12; kebijakan sandi (≥10, huruf+angka, ≤72 byte); pesan login generik + hash dummy (anti-enumerasi/timing); penguncian 5 gagal/username atau 20/IP per 15 menit; cookie sesi `HttpOnly`; JWT 8 jam; akun nonaktif/dihapus ditolak **segera** karena peran dan status dibaca ulang dari database di setiap permintaan.
- **Otorisasi (RBAC) berlapis:** `proxy.ts` (cookie) → setiap `page.tsx` memanggil `wajibIzinHalaman` → setiap server action dan route handler memanggil `wajibIzin`. **Dijaga tes otomatis**: file baru tanpa pemeriksaan izin menggagalkan `yarn test`. Layanan persetujuan memeriksa peran lagi (pertahanan berlapis).
- **Injeksi SQL:** semua nilai dari pengguna lewat placeholder `?`; satu-satunya penyisipan teks ke SQL adalah konstanta/fragmen yang dirakit kode, daftar putihnya dikunci tes. Filter enum divalidasi terhadap daftar sebelum dipakai. Diuji dengan masukan `' OR 1=1 --`, `%`, `x'; DROP TABLE ...`.
- **XSS:** React menghindari injeksi; tanpa `dangerouslySetInnerHTML`/`eval` (dijaga tes); CSP membatasi sumber; nama berkas PDF disusun dari nilai tervalidasi.
- **Mass assignment:** semua masukan melalui skema Zod yang membuang field tak dikenal; `statusAset` di form aset tidak dapat menimpa status `dipinjam`/`pemeliharaan`.
- **Integritas data:** transaksi dengan `SELECT ... FOR UPDATE` (urutan kunci konsisten: peminjaman → aset); keputusan ganda bersamaan diuji (hanya satu berhasil); `UNIQUE` satu peminjaman aktif per aset; tabel `persetujuan_peminjaman`, `riwayat_aset`, `log_audit` append-only lewat trigger; soft delete untuk pengguna dan aset.
- **Kebocoran informasi:** galat internal tidak dikirim ke klien (`bungkusRoute`/`bungkusAksi`); DTO klien tanpa field kata sandi (dijaga tes); log tidak memuat kredensial (diperiksa pada tiap fase); `/api/v1/health` hanya status ringkas; `X-Powered-By` dimatikan.
- **Rantai pasok:** `yarn audit` → 0 kerentanan (568 paket) saat tinjauan; `yarn.lock` dikomit.

## 3. Risiko sisa (diterima / perlu diketahui)
1. **Sesi JWT tanpa pencabutan sisi server.** Cookie curian tetap sah hingga 8 jam kecuali akun dinonaktifkan/dihapus/diubah perannya (berlaku segera). Mengganti kata sandi **tidak** mengakhiri sesi lain. Mitigasi: HTTPS wajib, masa sesi pendek; peningkatan: tabel sesi atau `token_version`.
2. **CSP memakai `'unsafe-inline'` untuk skrip** (Next.js menyisipkan skrip hidrasi; belum memakai nonce). Perlindungan XSS bertumpu pada escaping React.
3. **Pembatas login per-IP bergantung pada `X-Forwarded-For` yang dipercaya.** Proxy harus menimpa header itu (lihat `docs/deployment.md`). Penguncian per-username dapat disalahgunakan untuk mengunci akun korban selama 15 menit.
4. **Tanpa MFA** dan tanpa alur "lupa kata sandi"; reset dilakukan Admin lewat menu Pengguna.
5. **Pembatasan laju hanya untuk login dan ganti sandi.** Endpoint lain bergantung pada pembatasan di proxy (mis. `limit_req` nginx).
6. **Laporan** dimuat dalam memori hingga 5.000 baris per permintaan (ditandai bila terpotong).
7. **Belum ada pengujian browser otomatis di repositori.** Verifikasi Chrome dilakukan manual lewat skrip sementara; alur form hanya teruji lewat tes service/HTTP dan pemeriksaan tersebut.
8. **Belum diuji ke database development pengguna maupun server produksi**; semua uji integrasi memakai MySQL 9.3 terpisah.
