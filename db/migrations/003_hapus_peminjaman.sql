-- ---------------------------------------------------------------
-- Hapus peminjaman dari daftar (soft delete). Baris tidak benar-benar dihapus:
-- persetujuan, komentar, dan audit yang merujuknya tetap utuh. Hanya peminjaman
-- yang sudah selesai (Draft, Ditolak, Perlu Revisi, Dibatalkan, atau sudah
-- dikembalikan) yang boleh dihapus; aturan ini dijaga di aplikasi.
-- ---------------------------------------------------------------
ALTER TABLE peminjaman_aset
  ADD COLUMN dihapus_pada DATETIME NULL COMMENT 'bila terisi: tidak tampil di daftar peminjaman' AFTER updated_at;
ALTER TABLE peminjaman_aset
  ADD COLUMN dihapus_oleh INT NULL AFTER dihapus_pada;
ALTER TABLE peminjaman_aset
  ADD KEY idx_peminjaman_dihapus (dihapus_pada);
ALTER TABLE peminjaman_aset
  ADD CONSTRAINT fk_peminjaman_dihapus_oleh FOREIGN KEY (dihapus_oleh) REFERENCES pengguna (id_pengguna) ON DELETE RESTRICT;
