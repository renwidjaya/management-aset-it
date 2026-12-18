-- @copy right
-- @renwidjaya
-- www.renwidjaya.my.id
--
-- Migrasi 001: skema awal db_management_aset_it
-- Engine InnoDB, utf8mb4. Seluruh FK memakai ON DELETE RESTRICT.
-- Dijalankan pada database yang sudah dipilih (USE db_management_aset_it / lewat koneksi aplikasi).

-- ---------------------------------------------------------------
-- pengguna
-- ---------------------------------------------------------------
CREATE TABLE pengguna (
  id_pengguna    INT          NOT NULL AUTO_INCREMENT,
  nama_pengguna  VARCHAR(100) NOT NULL,
  username       VARCHAR(50)  NOT NULL,
  password       VARCHAR(255) NOT NULL COMMENT 'hash bcrypt, bukan plaintext',
  role           ENUM('admin','kepala_cabang') NOT NULL,
  aktif          TINYINT(1)   NOT NULL DEFAULT 1,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at     DATETIME     NULL,
  PRIMARY KEY (id_pengguna),
  UNIQUE KEY uq_pengguna_username (username),
  KEY idx_pengguna_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- kategori_aset
-- ---------------------------------------------------------------
CREATE TABLE kategori_aset (
  id_kategori    INT          NOT NULL AUTO_INCREMENT,
  kode_kategori  VARCHAR(20)  NOT NULL,
  nama_kategori  VARCHAR(100) NOT NULL,
  keterangan     TEXT         NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_kategori),
  UNIQUE KEY uq_kategori_kode (kode_kategori)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- lokasi_aset
-- ---------------------------------------------------------------
CREATE TABLE lokasi_aset (
  id_lokasi   INT          NOT NULL AUTO_INCREMENT,
  cabang      VARCHAR(100) NOT NULL,
  gedung      VARCHAR(100) NULL,
  lantai      VARCHAR(30)  NULL,
  ruangan     VARCHAR(100) NULL,
  keterangan  TEXT         NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_lokasi),
  KEY idx_lokasi_cabang (cabang)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- aset_it
-- ---------------------------------------------------------------
CREATE TABLE aset_it (
  id_aset             INT           NOT NULL AUTO_INCREMENT,
  id_kategori         INT           NOT NULL,
  id_pengguna         INT           NOT NULL COMMENT 'pengguna yang mencatat aset',
  id_lokasi           INT           NULL,
  kode_aset           VARCHAR(30)   NOT NULL,
  nama_aset           VARCHAR(120)  NOT NULL,
  merek               VARCHAR(80)   NULL,
  model               VARCHAR(80)   NULL,
  nomor_seri          VARCHAR(100)  NULL,
  spesifikasi         TEXT          NULL,
  kondisi             ENUM('layak','tidak_layak') NOT NULL DEFAULT 'layak',
  keterangan_kondisi  TEXT          NULL,
  lokasi              VARCHAR(100)  NULL COMMENT 'keterangan lokasi (teks) dari riset',
  penanggung_jawab    VARCHAR(100)  NULL,
  tanggal_pembelian   DATE          NULL,
  nilai_beli          DECIMAL(15,2) NULL,
  nilai_jual          DECIMAL(15,2) NULL,
  masa_aset           INT           NULL COMMENT 'jangka pemakaian dalam bulan',
  status_aset         ENUM('tersedia','dipinjam','pemeliharaan','nonaktif') NOT NULL DEFAULT 'tersedia',
  tanggal_input       DATE          NOT NULL,
  created_at          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at          DATETIME      NULL,
  PRIMARY KEY (id_aset),
  UNIQUE KEY uq_aset_kode (kode_aset),
  KEY idx_aset_kategori (id_kategori),
  KEY idx_aset_pengguna (id_pengguna),
  KEY idx_aset_lokasi (id_lokasi),
  KEY idx_aset_kondisi (kondisi),
  KEY idx_aset_status (status_aset),
  KEY idx_aset_nama (nama_aset),
  CONSTRAINT fk_aset_kategori FOREIGN KEY (id_kategori) REFERENCES kategori_aset (id_kategori) ON DELETE RESTRICT,
  CONSTRAINT fk_aset_pengguna FOREIGN KEY (id_pengguna) REFERENCES pengguna (id_pengguna) ON DELETE RESTRICT,
  CONSTRAINT fk_aset_lokasi   FOREIGN KEY (id_lokasi)   REFERENCES lokasi_aset (id_lokasi) ON DELETE RESTRICT,
  -- BR-01: tidak layak wajib punya keterangan
  CONSTRAINT ck_aset_ket_kondisi CHECK (
    kondisi = 'layak' OR (keterangan_kondisi IS NOT NULL AND CHAR_LENGTH(TRIM(keterangan_kondisi)) > 0)
  ),
  CONSTRAINT ck_aset_nilai CHECK (
    (nilai_beli IS NULL OR nilai_beli >= 0) AND (nilai_jual IS NULL OR nilai_jual >= 0)
  ),
  CONSTRAINT ck_aset_masa CHECK (masa_aset IS NULL OR masa_aset > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- peminjaman_aset
-- ---------------------------------------------------------------
CREATE TABLE peminjaman_aset (
  id_peminjaman            INT          NOT NULL AUTO_INCREMENT,
  id_aset                  INT          NOT NULL,
  id_pengguna              INT          NOT NULL COMMENT 'pengaju (admin)',
  nama_peminjam            VARCHAR(100) NOT NULL,
  tujuan                   TEXT         NOT NULL,
  tanggal_pinjam           DATE         NOT NULL,
  tanggal_rencana_kembali  DATE         NOT NULL,
  tanggal_kembali          DATE         NULL,
  kondisi_kembali          ENUM('layak','tidak_layak') NULL,
  keterangan_kembali       TEXT         NULL,
  status                   ENUM('DRAFT','PENDING','APPROVED','REJECTED','REVISION_REQUESTED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  -- A5: satu aset hanya boleh punya satu peminjaman aktif (APPROVED & belum kembali)
  aset_aktif               INT GENERATED ALWAYS AS (
    CASE WHEN status = 'APPROVED' AND tanggal_kembali IS NULL THEN id_aset ELSE NULL END
  ) VIRTUAL,
  created_at               DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at               DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_peminjaman),
  UNIQUE KEY uq_peminjaman_aset_aktif (aset_aktif),
  KEY idx_peminjaman_aset (id_aset, status),
  KEY idx_peminjaman_pengguna (id_pengguna),
  KEY idx_peminjaman_status (status),
  CONSTRAINT fk_peminjaman_aset     FOREIGN KEY (id_aset)     REFERENCES aset_it (id_aset) ON DELETE RESTRICT,
  CONSTRAINT fk_peminjaman_pengguna FOREIGN KEY (id_pengguna) REFERENCES pengguna (id_pengguna) ON DELETE RESTRICT,
  -- BR-10
  CONSTRAINT ck_peminjaman_tanggal CHECK (tanggal_rencana_kembali >= tanggal_pinjam),
  CONSTRAINT ck_peminjaman_kembali CHECK (tanggal_kembali IS NULL OR tanggal_kembali >= tanggal_pinjam),
  CONSTRAINT ck_peminjaman_ket_kembali CHECK (
    kondisi_kembali IS NULL OR kondisi_kembali = 'layak'
    OR (keterangan_kembali IS NOT NULL AND CHAR_LENGTH(TRIM(keterangan_kembali)) > 0)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- persetujuan_peminjaman (append-only)
-- ---------------------------------------------------------------
CREATE TABLE persetujuan_peminjaman (
  id_persetujuan  INT      NOT NULL AUTO_INCREMENT,
  id_peminjaman   INT      NOT NULL,
  id_pengguna     INT      NOT NULL COMMENT 'kepala cabang pemutus',
  keputusan       ENUM('APPROVED','REJECTED','REVISION_REQUESTED') NOT NULL,
  komentar        TEXT     NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_persetujuan),
  KEY idx_persetujuan_peminjaman (id_peminjaman),
  KEY idx_persetujuan_pengguna (id_pengguna),
  CONSTRAINT fk_persetujuan_peminjaman FOREIGN KEY (id_peminjaman) REFERENCES peminjaman_aset (id_peminjaman) ON DELETE RESTRICT,
  CONSTRAINT fk_persetujuan_pengguna   FOREIGN KEY (id_pengguna)   REFERENCES pengguna (id_pengguna) ON DELETE RESTRICT,
  -- BR-09: tolak / revisi wajib berkomentar
  CONSTRAINT ck_persetujuan_komentar CHECK (
    keputusan = 'APPROVED' OR (komentar IS NOT NULL AND CHAR_LENGTH(TRIM(komentar)) > 0)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- komentar_aset
-- ---------------------------------------------------------------
CREATE TABLE komentar_aset (
  id_komentar    INT      NOT NULL AUTO_INCREMENT,
  id_pengguna    INT      NOT NULL,
  id_aset        INT      NULL,
  id_peminjaman  INT      NULL,
  isi            TEXT     NOT NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_komentar),
  KEY idx_komentar_pengguna (id_pengguna),
  KEY idx_komentar_aset (id_aset, created_at),
  KEY idx_komentar_peminjaman (id_peminjaman, created_at),
  CONSTRAINT fk_komentar_pengguna   FOREIGN KEY (id_pengguna)   REFERENCES pengguna (id_pengguna) ON DELETE RESTRICT,
  CONSTRAINT fk_komentar_aset       FOREIGN KEY (id_aset)       REFERENCES aset_it (id_aset) ON DELETE RESTRICT,
  CONSTRAINT fk_komentar_peminjaman FOREIGN KEY (id_peminjaman) REFERENCES peminjaman_aset (id_peminjaman) ON DELETE RESTRICT,
  CONSTRAINT ck_komentar_target CHECK (id_aset IS NOT NULL OR id_peminjaman IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- pemeliharaan_aset
-- ---------------------------------------------------------------
CREATE TABLE pemeliharaan_aset (
  id_pemeliharaan  INT           NOT NULL AUTO_INCREMENT,
  id_aset          INT           NOT NULL,
  id_pengguna      INT           NOT NULL,
  tanggal_laporan  DATE          NOT NULL,
  tanggal_selesai  DATE          NULL,
  deskripsi        TEXT          NOT NULL,
  biaya            DECIMAL(15,2) NULL,
  status           ENUM('dilaporkan','diproses','selesai','dibatalkan') NOT NULL DEFAULT 'dilaporkan',
  created_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_pemeliharaan),
  KEY idx_pemeliharaan_aset (id_aset, status),
  KEY idx_pemeliharaan_pengguna (id_pengguna),
  CONSTRAINT fk_pemeliharaan_aset     FOREIGN KEY (id_aset)     REFERENCES aset_it (id_aset) ON DELETE RESTRICT,
  CONSTRAINT fk_pemeliharaan_pengguna FOREIGN KEY (id_pengguna) REFERENCES pengguna (id_pengguna) ON DELETE RESTRICT,
  CONSTRAINT ck_pemeliharaan_biaya   CHECK (biaya IS NULL OR biaya >= 0),
  CONSTRAINT ck_pemeliharaan_tanggal CHECK (tanggal_selesai IS NULL OR tanggal_selesai >= tanggal_laporan)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- riwayat_aset (append-only)
-- ---------------------------------------------------------------
CREATE TABLE riwayat_aset (
  id_riwayat       BIGINT      NOT NULL AUTO_INCREMENT,
  id_aset          INT         NOT NULL,
  id_pengguna      INT         NOT NULL,
  jenis_aktivitas  VARCHAR(50) NOT NULL COMMENT 'mis. aset_dibuat, aset_diubah, penugasan, peminjaman_disetujui',
  data_lama        JSON        NULL,
  data_baru        JSON        NULL,
  created_at       DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_riwayat),
  KEY idx_riwayat_aset (id_aset, created_at),
  KEY idx_riwayat_pengguna (id_pengguna),
  KEY idx_riwayat_waktu (created_at),
  CONSTRAINT fk_riwayat_aset     FOREIGN KEY (id_aset)     REFERENCES aset_it (id_aset) ON DELETE RESTRICT,
  CONSTRAINT fk_riwayat_pengguna FOREIGN KEY (id_pengguna) REFERENCES pengguna (id_pengguna) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- laporan_aset
-- ---------------------------------------------------------------
CREATE TABLE laporan_aset (
  id_laporan     INT          NOT NULL AUTO_INCREMENT,
  id_pengguna    INT          NOT NULL,
  judul_laporan  VARCHAR(150) NOT NULL,
  filter_info    VARCHAR(150) NULL,
  tanggal_cetak  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_laporan),
  KEY idx_laporan_pengguna (id_pengguna),
  KEY idx_laporan_tanggal (tanggal_cetak),
  CONSTRAINT fk_laporan_pengguna FOREIGN KEY (id_pengguna) REFERENCES pengguna (id_pengguna) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- log_audit (append-only): login dan aksi sensitif
-- ---------------------------------------------------------------
CREATE TABLE log_audit (
  id_log       BIGINT       NOT NULL AUTO_INCREMENT,
  id_pengguna  INT          NULL COMMENT 'NULL untuk login gagal / tidak dikenal',
  aksi         VARCHAR(60)  NOT NULL,
  entitas      VARCHAR(40)  NULL,
  id_entitas   VARCHAR(40)  NULL,
  detail       JSON         NULL,
  alamat_ip    VARCHAR(45)  NULL,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_log),
  KEY idx_audit_pengguna (id_pengguna),
  KEY idx_audit_aksi (aksi, created_at),
  CONSTRAINT fk_audit_pengguna FOREIGN KEY (id_pengguna) REFERENCES pengguna (id_pengguna) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------
-- Trigger: tabel append-only tidak boleh diubah / dihapus (BR-08, BR-11)
-- Catatan: bila binary log aktif, pembuat trigger butuh hak SUPER atau
-- log_bin_trust_function_creators=1 (lihat docs/database-design.md).
-- ---------------------------------------------------------------
CREATE TRIGGER trg_persetujuan_no_update BEFORE UPDATE ON persetujuan_peminjaman
  FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'persetujuan_peminjaman bersifat append-only';
CREATE TRIGGER trg_persetujuan_no_delete BEFORE DELETE ON persetujuan_peminjaman
  FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'persetujuan_peminjaman bersifat append-only';

CREATE TRIGGER trg_riwayat_no_update BEFORE UPDATE ON riwayat_aset
  FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'riwayat_aset bersifat append-only';
CREATE TRIGGER trg_riwayat_no_delete BEFORE DELETE ON riwayat_aset
  FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'riwayat_aset bersifat append-only';

CREATE TRIGGER trg_audit_no_update BEFORE UPDATE ON log_audit
  FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'log_audit bersifat append-only';
CREATE TRIGGER trg_audit_no_delete BEFORE DELETE ON log_audit
  FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'log_audit bersifat append-only';
