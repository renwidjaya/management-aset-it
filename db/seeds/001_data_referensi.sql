-- @copy right
-- @renwidjaya
-- www.renwidjaya.my.id
--
-- Seed 001: data referensi (kategori awal). Aman dijalankan berulang.
-- Akun admin dan kepala cabang TIDAK di sini: dibuat lewat skrip seed
-- yang menghash password dari variabel lingkungan (Phase 5).

INSERT INTO kategori_aset (kode_kategori, nama_kategori, keterangan) VALUES
  ('LPT', 'Laptop',            'Komputer jinjing'),
  ('PC',  'Komputer Desktop',  'Komputer meja / PC'),
  ('MON', 'Monitor',           'Layar monitor'),
  ('PRN', 'Printer',           'Printer dan perangkat cetak'),
  ('NET', 'Perangkat Jaringan','Router, switch, access point, dan sejenisnya')
ON DUPLICATE KEY UPDATE
  nama_kategori = VALUES(nama_kategori),
  keterangan    = VALUES(keterangan);
