-- ---------------------------------------------------------------
-- Hapus (sembunyikan) keputusan dari daftar "Keputusan terbaru".
-- persetujuan_peminjaman tetap append-only (BR-08): baris TIDAK dihapus dan
-- tetap tampil di detail peminjaman. Kolom baru hanya menandai baris yang
-- disembunyikan dari daftar riwayat Kepala Cabang.
-- ---------------------------------------------------------------
ALTER TABLE persetujuan_peminjaman
  ADD COLUMN disembunyikan_pada DATETIME NULL COMMENT 'bila terisi: tidak tampil di daftar Keputusan terbaru' AFTER created_at;
ALTER TABLE persetujuan_peminjaman
  ADD COLUMN disembunyikan_oleh INT NULL AFTER disembunyikan_pada;
ALTER TABLE persetujuan_peminjaman
  ADD KEY idx_persetujuan_disembunyikan (disembunyikan_pada);
ALTER TABLE persetujuan_peminjaman
  ADD CONSTRAINT fk_persetujuan_disembunyikan_oleh FOREIGN KEY (disembunyikan_oleh) REFERENCES pengguna (id_pengguna) ON DELETE RESTRICT;

-- Trigger UPDATE diperlonggar: hanya boleh mengisi penanda sembunyi (dari NULL),
-- semua kolom lain wajib tetap sama. Menampilkan kembali / mengubah isi tetap ditolak.
DROP TRIGGER IF EXISTS trg_persetujuan_no_update;
CREATE TRIGGER trg_persetujuan_no_update BEFORE UPDATE ON persetujuan_peminjaman
  FOR EACH ROW
  IF NOT (
    NEW.id_persetujuan <=> OLD.id_persetujuan AND NEW.id_peminjaman <=> OLD.id_peminjaman
    AND NEW.id_pengguna <=> OLD.id_pengguna AND NEW.keputusan <=> OLD.keputusan
    AND NEW.komentar <=> OLD.komentar AND NEW.created_at <=> OLD.created_at
    AND OLD.disembunyikan_pada IS NULL AND NEW.disembunyikan_pada IS NOT NULL
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'persetujuan_peminjaman bersifat append-only';
  END IF;
