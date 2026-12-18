-- @copy right
-- @renwidjaya
-- www.renwidjaya.my.id
--
-- Data CONTOH untuk pengembangan/uji coba (yarn db:seed-contoh). JANGAN dijalankan di produksi.
-- Prasyarat: yarn db:migrate, yarn db:seed, yarn db:seed-akun (akun admin & kepala cabang harus ada).
-- Aman dijalankan berulang: setiap baris dijaga agar tidak terduplikasi.

SET @admin  = (SELECT id_pengguna FROM pengguna WHERE role = 'admin'         AND deleted_at IS NULL ORDER BY id_pengguna LIMIT 1);
SET @kepala = (SELECT id_pengguna FROM pengguna WHERE role = 'kepala_cabang' AND deleted_at IS NULL ORDER BY id_pengguna LIMIT 1);

-- Lokasi ------------------------------------------------------------
INSERT INTO lokasi_aset (cabang, gedung, lantai, ruangan, keterangan)
SELECT * FROM (
  SELECT 'Kantor Cabang Utama' AS cabang, 'Gedung A' AS gedung, '1' AS lantai, 'Ruang Operasional' AS ruangan, 'Area layanan nasabah' AS keterangan UNION ALL
  SELECT 'Kantor Cabang Utama', 'Gedung A', '2', 'Ruang IT',          'Ruang server dan helpdesk' UNION ALL
  SELECT 'Kantor Cabang Utama', 'Gedung B', '1', 'Ruang Rapat Utama', 'Ruang rapat besar'
) l
WHERE NOT EXISTS (SELECT 1 FROM lokasi_aset x WHERE x.cabang = l.cabang AND x.ruangan = l.ruangan);

SET @lok_ops = (SELECT id_lokasi FROM lokasi_aset WHERE ruangan = 'Ruang Operasional'  ORDER BY id_lokasi LIMIT 1);
SET @lok_it  = (SELECT id_lokasi FROM lokasi_aset WHERE ruangan = 'Ruang IT'           ORDER BY id_lokasi LIMIT 1);
SET @lok_rpt = (SELECT id_lokasi FROM lokasi_aset WHERE ruangan = 'Ruang Rapat Utama'  ORDER BY id_lokasi LIMIT 1);

-- Aset --------------------------------------------------------------
INSERT INTO aset_it
  (id_kategori, id_pengguna, id_lokasi, kode_aset, nama_aset, merek, model, nomor_seri, spesifikasi,
   kondisi, keterangan_kondisi, penanggung_jawab, tanggal_pembelian, nilai_beli, nilai_jual, masa_aset, status_aset, tanggal_input)
SELECT k.id_kategori, @admin, d.id_lokasi, d.kode_aset, d.nama_aset, d.merek, d.model, d.nomor_seri, d.spesifikasi,
       d.kondisi, d.keterangan_kondisi, d.penanggung_jawab, d.tanggal_pembelian, d.nilai_beli, d.nilai_jual, d.masa_aset, d.status_aset, CURDATE()
FROM (
  SELECT 'LPT' kode_kat, @lok_it  id_lokasi, 'LPT-2026-001' kode_aset, 'Laptop Staf IT 1'        nama_aset, 'Dell'   merek, 'Latitude 5440'  model, 'DL5440-0001' nomor_seri, 'Core i5, RAM 16 GB, SSD 512 GB' spesifikasi, 'layak' kondisi, NULL keterangan_kondisi, 'Budi Santoso' penanggung_jawab, '2025-02-10' tanggal_pembelian, 16500000 nilai_beli, 14000000 nilai_jual, 48 masa_aset, 'tersedia' status_aset UNION ALL
  SELECT 'LPT', @lok_ops, 'LPT-2026-002', 'Laptop Customer Service', 'Lenovo', 'ThinkPad E14',   'LN-E14-0002', 'Core i5, RAM 8 GB, SSD 256 GB',  'layak',       NULL, 'Dewi Lestari', '2025-03-15', 13200000, 11000000, 48, 'dipinjam'      UNION ALL
  SELECT 'LPT', @lok_it,  'LPT-2026-003', 'Laptop Cadangan',          'HP',     'ProBook 440 G9','HP-440-0003', 'Core i5, RAM 8 GB, HDD 1 TB',    'tidak_layak', 'Engsel patah dan baterai menggembung', 'Budi Santoso', '2023-06-20', 11800000, 6000000, 48, 'pemeliharaan' UNION ALL
  SELECT 'PC',  @lok_ops, 'PC-2026-001',  'PC Teller 1',              'Dell',   'OptiPlex 3000', 'OP3000-0004', 'Core i3, RAM 8 GB, SSD 256 GB',  'layak',       NULL, 'Rina Marlina', '2024-08-05', 9800000, 8200000, 60, 'tersedia'     UNION ALL
  SELECT 'PC',  @lok_ops, 'PC-2026-002',  'PC Teller 2',              'Dell',   'OptiPlex 3000', 'OP3000-0005', 'Core i3, RAM 8 GB, SSD 256 GB',  'layak',       NULL, 'Rina Marlina', '2024-08-05', 9800000, 8200000, 60, 'tersedia'     UNION ALL
  SELECT 'MON', @lok_ops, 'MON-2026-001', 'Monitor 24 inci Teller',   'LG',     '24MK430H',      'LG24-0006',   'Full HD IPS 24 inci',          'layak',       NULL, 'Rina Marlina', '2024-08-05', 2100000, 1700000, 60, 'tersedia'     UNION ALL
  SELECT 'MON', @lok_it,  'MON-2026-002', 'Monitor Lama Gudang',      'Samsung','S19',           'SM19-0007',   '19 inci VGA',                  'tidak_layak', 'Panel bergaris dan sudah tidak ekonomis diperbaiki', 'Budi Santoso', '2019-01-12', 1500000, 200000, 60, 'nonaktif' UNION ALL
  SELECT 'PRN', @lok_ops, 'PRN-2026-001', 'Printer Layanan',          'Epson',  'L3250',         'EP-L3250-0008','Printer tinta multifungsi',   'layak',       NULL, 'Dewi Lestari', '2025-01-20', 3200000, 2800000, 36, 'tersedia'     UNION ALL
  SELECT 'NET', @lok_it,  'NET-2026-001', 'Switch Lantai 2',          'Cisco',  'CBS250-24T',    'CS250-0009',  'Switch 24 port Gigabit',       'layak',       NULL, 'Budi Santoso', '2024-11-11', 7400000, 6500000, 72, 'tersedia'     UNION ALL
  SELECT 'NET', @lok_rpt, 'NET-2026-002', 'Access Point Ruang Rapat', 'TP-Link','EAP610',        'TP-EAP-0010', 'Wi-Fi 6 AX1800',               'layak',       NULL, 'Budi Santoso', '2025-04-02', 1900000, 1700000, 60, 'tersedia'
) d
JOIN kategori_aset k ON k.kode_kategori = d.kode_kat
WHERE NOT EXISTS (SELECT 1 FROM aset_it a WHERE a.kode_aset = d.kode_aset);

SET @a1  = (SELECT id_aset FROM aset_it WHERE kode_aset = 'LPT-2026-001');
SET @a2  = (SELECT id_aset FROM aset_it WHERE kode_aset = 'LPT-2026-002');
SET @a3  = (SELECT id_aset FROM aset_it WHERE kode_aset = 'LPT-2026-003');
SET @a4  = (SELECT id_aset FROM aset_it WHERE kode_aset = 'PC-2026-001');
SET @a5  = (SELECT id_aset FROM aset_it WHERE kode_aset = 'PC-2026-002');
SET @a6  = (SELECT id_aset FROM aset_it WHERE kode_aset = 'MON-2026-001');
SET @a8  = (SELECT id_aset FROM aset_it WHERE kode_aset = 'PRN-2026-001');

-- Riwayat "aset dibuat" untuk aset contoh yang belum punya riwayat
INSERT INTO riwayat_aset (id_aset, id_pengguna, jenis_aktivitas, data_lama, data_baru)
SELECT a.id_aset, @admin, 'aset_dibuat', NULL, JSON_OBJECT('kodeAset', a.kode_aset, 'namaAset', a.nama_aset)
FROM aset_it a
WHERE a.kode_aset IN ('LPT-2026-001','LPT-2026-002','LPT-2026-003','PC-2026-001','PC-2026-002','MON-2026-001','MON-2026-002','PRN-2026-001','NET-2026-001','NET-2026-002')
  AND NOT EXISTS (SELECT 1 FROM riwayat_aset r WHERE r.id_aset = a.id_aset AND r.jenis_aktivitas = 'aset_dibuat');

-- Peminjaman --------------------------------------------------------
INSERT INTO peminjaman_aset (id_aset, id_pengguna, nama_peminjam, tujuan, tanggal_pinjam, tanggal_rencana_kembali, tanggal_kembali, kondisi_kembali, status)
SELECT p.id_aset, @admin, p.nama_peminjam, p.tujuan, p.tanggal_pinjam, p.tanggal_rencana_kembali, p.tanggal_kembali, p.kondisi_kembali, p.status
FROM (
  SELECT @a2 id_aset, 'Dewi Lestari' nama_peminjam, 'Kerja dari lokasi nasabah korporat'   tujuan, DATE_SUB(CURDATE(), INTERVAL 5 DAY) tanggal_pinjam, DATE_ADD(CURDATE(), INTERVAL 5 DAY) tanggal_rencana_kembali, NULL tanggal_kembali, NULL kondisi_kembali, 'APPROVED' status UNION ALL
  SELECT @a6, 'Rina Marlina',  'Dipakai sementara untuk presentasi internal',          DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_SUB(CURDATE(), INTERVAL 25 DAY), DATE_SUB(CURDATE(), INTERVAL 26 DAY), 'layak', 'APPROVED' UNION ALL
  SELECT @a1, 'Agus Pratama',  'Pelatihan staf baru selama dua hari',                  DATE_ADD(CURDATE(), INTERVAL 2 DAY),  DATE_ADD(CURDATE(), INTERVAL 4 DAY),  NULL, NULL, 'PENDING' UNION ALL
  SELECT @a4, 'Siska Amelia',  'Pengganti PC yang sedang rusak di unit layanan',       DATE_ADD(CURDATE(), INTERVAL 1 DAY),  DATE_ADD(CURDATE(), INTERVAL 8 DAY),  NULL, NULL, 'PENDING' UNION ALL
  SELECT @a8, 'Hendra Wijaya', 'Cetak dokumen acara akhir pekan',                      DATE_SUB(CURDATE(), INTERVAL 12 DAY), DATE_SUB(CURDATE(), INTERVAL 10 DAY), NULL, NULL, 'REJECTED'
) p
WHERE p.id_aset IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM peminjaman_aset x WHERE x.id_aset = p.id_aset AND x.tujuan = p.tujuan);

-- Keputusan kepala cabang (tabel append-only: hanya diisi bila belum ada keputusan)
INSERT INTO persetujuan_peminjaman (id_peminjaman, id_pengguna, keputusan, komentar)
SELECT m.id_peminjaman, @kepala, m.status,
       CASE m.status WHEN 'REJECTED' THEN 'Printer dibutuhkan untuk layanan nasabah pada hari yang sama. Silakan ajukan ulang di waktu lain.' ELSE 'Disetujui.' END
FROM peminjaman_aset m
WHERE m.status IN ('APPROVED','REJECTED') AND @kepala IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM persetujuan_peminjaman p WHERE p.id_peminjaman = m.id_peminjaman);

INSERT INTO riwayat_aset (id_aset, id_pengguna, jenis_aktivitas, data_lama, data_baru)
SELECT m.id_aset, @kepala, 'peminjaman_disetujui', NULL, JSON_OBJECT('idPeminjaman', m.id_peminjaman, 'peminjam', m.nama_peminjam)
FROM peminjaman_aset m
WHERE m.status = 'APPROVED' AND @kepala IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM riwayat_aset r WHERE r.id_aset = m.id_aset AND r.jenis_aktivitas = 'peminjaman_disetujui');

-- Komentar contoh pada pengajuan yang masih menunggu
INSERT INTO komentar_aset (id_pengguna, id_peminjaman, isi)
SELECT @kepala, m.id_peminjaman, 'Mohon cantumkan nama pendamping selama pelatihan.'
FROM peminjaman_aset m
WHERE m.id_aset = @a1 AND m.status = 'PENDING' AND @kepala IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM komentar_aset k WHERE k.id_peminjaman = m.id_peminjaman);

-- Pemeliharaan ------------------------------------------------------
INSERT INTO pemeliharaan_aset (id_aset, id_pengguna, tanggal_laporan, tanggal_selesai, deskripsi, biaya, status)
SELECT p.id_aset, @admin, p.tanggal_laporan, p.tanggal_selesai, p.deskripsi, p.biaya, p.status
FROM (
  SELECT @a3 id_aset, DATE_SUB(CURDATE(), INTERVAL 3 DAY) tanggal_laporan, NULL tanggal_selesai, 'Engsel patah dan baterai menggembung, menunggu suku cadang' deskripsi, NULL biaya, 'diproses' status UNION ALL
  SELECT @a5, DATE_SUB(CURDATE(), INTERVAL 40 DAY), DATE_SUB(CURDATE(), INTERVAL 37 DAY), 'Penggantian SSD yang gagal baca', 850000, 'selesai'
) p
WHERE p.id_aset IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM pemeliharaan_aset x WHERE x.id_aset = p.id_aset AND x.deskripsi = p.deskripsi);
