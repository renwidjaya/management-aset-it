# Panduan Deployment

Panduan ini untuk menjalankan aplikasi di server sendiri (Linux) dengan Node.js, MySQL, dan reverse proxy.
Perintah `yarn build` + `yarn start` sudah diverifikasi pada lingkungan lokal; langkah server (systemd, nginx, HTTPS) disusun
dari konfigurasi baku dan **belum diuji di server produksi** — uji di staging dahulu.

## 1. Prasyarat
- Node.js ≥ 20 dan Yarn 1.x
- MySQL 8+ (diuji dengan 9.3), charset `utf8mb4`
- Reverse proxy dengan HTTPS (nginx/Caddy). **HTTPS wajib** di produksi: cookie sesi dan HSTS bergantung padanya.

## 2. Database dan hak akses (prinsip hak minimum)
Gunakan **dua user MySQL** agar aplikasi yang berjalan tidak bisa mengubah skema:

```sql
CREATE DATABASE db_management_aset_it CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- User migrasi: dipakai manual saat deploy (membuat tabel, indeks, trigger)
CREATE USER 'aset_migrasi'@'localhost' IDENTIFIED BY '<sandi-kuat-1>';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES, TRIGGER, DROP
  ON db_management_aset_it.* TO 'aset_migrasi'@'localhost';

-- User aplikasi: dipakai proses yang berjalan
CREATE USER 'aset_app'@'localhost' IDENTIFIED BY '<sandi-kuat-2>';
GRANT SELECT, INSERT, UPDATE, DELETE ON db_management_aset_it.* TO 'aset_app'@'localhost';
```
Aplikasi hanya memakai `DELETE` untuk kategori dan lokasi yang belum dipakai; data lain dihapus lunak (soft delete).
Tabel riwayat, persetujuan, dan audit dilindungi trigger agar tidak bisa diubah/dihapus walau lewat user aplikasi.

Bila binary log aktif dan user migrasi bukan `root`, pembuatan trigger memerlukan `SET GLOBAL log_bin_trust_function_creators = 1;`
(dijalankan `root` sekali) atau jalankan migrasi dengan `root`. Lihat `docs/database-design.md`.

## 3. Variabel lingkungan (`.env` di server, jangan di-commit)
| Variabel | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | ya | `mysql://aset_app:SANDI@127.0.0.1:3306/db_management_aset_it` (URL-encode karakter khusus pada sandi) |
| `AUTH_SECRET` | ya | `openssl rand -base64 32`; ganti = semua sesi berakhir |
| `AUTH_TRUST_HOST` | ya | `true` (aplikasi berjalan di belakang reverse proxy) |
| `DB_TIMEZONE` | tidak | default `+07:00` |
| `DB_POOL_LIMIT` | tidak | default `10` |
| `SEED_ADMIN_*`, `SEED_KEPALA_*` | hanya saat membuat akun awal | hapus dari `.env` setelah akun dibuat |

Simpan `.env` dengan izin `chmod 600` dan milik user layanan.

## 4. Build dan inisialisasi
```bash
yarn install --frozen-lockfile
yarn build

# Migrasi memakai user migrasi (DATABASE_URL sementara):
DATABASE_URL="mysql://aset_migrasi:SANDI@127.0.0.1:3306/db_management_aset_it" yarn db:migrate
DATABASE_URL="mysql://aset_migrasi:SANDI@127.0.0.1:3306/db_management_aset_it" yarn db:seed

# Akun awal (sekali saja; tidak menimpa akun yang sudah ada). Isi SEED_* di .env dahulu.
yarn db:seed-akun
```
Setelah login pertama, **ganti kata sandi** lewat menu Pengaturan.

## 5. Menjalankan sebagai layanan (systemd)
`/etc/systemd/system/aset-it.service`:
```ini
[Unit]
Description=Manajemen Aset IT
After=network.target mysql.service

[Service]
Type=simple
User=aset
WorkingDirectory=/opt/aset-it
EnvironmentFile=/opt/aset-it/.env
Environment=NODE_ENV=production
ExecStart=/usr/bin/yarn start -p 3000 -H 127.0.0.1
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
ProtectSystem=full

[Install]
WantedBy=multi-user.target
```
`sudo systemctl enable --now aset-it`. Aplikasi mendengarkan di `127.0.0.1` saja; hanya reverse proxy yang menghadap internet.

## 6. Reverse proxy (nginx) dan HTTPS
```nginx
server {
  listen 443 ssl http2;
  server_name aset.contoh.go.id;
  # ssl_certificate / ssl_certificate_key (mis. dari certbot)

  client_max_body_size 1m;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    # PENTING: TIMPA, jangan tambahkan, agar klien tidak bisa memalsukan IP (dipakai pembatas login).
    proxy_set_header X-Forwarded-For $remote_addr;
  }
}
server { listen 80; server_name aset.contoh.go.id; return 301 https://$host$request_uri; }
```
Mengapa penting: pembatasan login per-IP dan pemeriksaan Origin (CSRF REST) membaca `X-Forwarded-For` / `Host`.

## 7. Pemeriksaan setelah deploy
- `GET /api/v1/health` → 200 (`database: terhubung`); 503 bila MySQL tak terjangkau.
- Header respons memuat `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`.
- Login admin dan kepala cabang, buka Dashboard, unduh satu laporan PDF.
- Cookie sesi bertanda `HttpOnly` dan `Secure` (cek di DevTools → Application).

## 8. Pembaruan, cadangan, dan pemulihan
- **Cadangan sebelum migrasi:** `mysqldump --single-transaction --routines --triggers db_management_aset_it > cadangan-$(date +%F).sql`. Jadwalkan harian (cron) dan simpan di luar server.
- **Pembaruan:** tarik kode → `yarn install --frozen-lockfile` → cadangan → `yarn db:migrate` (user migrasi) → `yarn build` → `systemctl restart aset-it`.
- **Migrasi bersifat maju saja** (checksum disimpan di `schema_migrasi`; file yang sudah dijalankan tidak boleh diubah). Rollback = pulihkan cadangan dan kode versi sebelumnya.
- **Pemulihan:** `mysql db_management_aset_it < cadangan.sql`.
- **Log:** keluaran terstruktur ke stdout/stderr (`journalctl -u aset-it`). Kata sandi dan token disamarkan; riwayat tindakan penting ada di tabel `log_audit`.

## 9. Docker
Belum disediakan karena tidak dapat diuji pada lingkungan pengembangan ini. Bila diperlukan, tambahkan `output: "standalone"` di
`next.config.ts` dan perhatikan bahwa `pdfkit` harus ikut tersalin (ia memuat berkas font dari `node_modules` saat runtime).
