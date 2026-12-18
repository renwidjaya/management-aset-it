// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { BATAS_BARIS_LAPORAN, type FilterLaporan } from "@/features/laporan/types";
import { db, type NilaiSql, type Pelaksana } from "@/lib/db";
import { polaMengandung } from "@/lib/utils/sql";

/** Mengambil BATAS+1 baris agar pemanggil tahu data terpotong. */
const BATAS = BATAS_BARIS_LAPORAN + 1;

interface Klausa {
  where: string[];
  param: NilaiSql[];
}

const baru = (awal: string[] = []): Klausa => ({ where: [...awal], param: [] });
const gabung = (k: Klausa) => (k.where.length ? `WHERE ${k.where.join(" AND ")}` : "");

function tanggal(k: Klausa, kolom: string, f: FilterLaporan) {
  if (f.dari) {
    k.where.push(`${kolom} >= ?`);
    k.param.push(f.dari);
  }
  if (f.sampai) {
    k.where.push(`${kolom} < DATE_ADD(?, INTERVAL 1 DAY)`);
    k.param.push(f.sampai);
  }
}

function sama(k: Klausa, kolom: string, nilai: NilaiSql | undefined) {
  if (nilai !== undefined && nilai !== null) {
    k.where.push(`${kolom} = ?`);
    k.param.push(nilai);
  }
}

function cari(k: Klausa, kolom: string[], q: string | undefined) {
  if (!q) return;
  k.where.push(`(${kolom.map((c) => `${c} LIKE ?`).join(" OR ")})`);
  for (let i = 0; i < kolom.length; i++) k.param.push(polaMengandung(q));
}

export async function inventaris(f: FilterLaporan, x: Pelaksana = db): Promise<RowDataPacket[]> {
  const k = baru(["a.deleted_at IS NULL"]);
  tanggal(k, "a.tanggal_input", f);
  sama(k, "a.id_kategori", f.idKategori);
  sama(k, "a.status_aset", f.status);
  sama(k, "a.kondisi", f.kondisi);
  cari(k, ["a.kode_aset", "a.nama_aset", "a.merek", "a.model", "a.nomor_seri", "a.penanggung_jawab"], f.q);
  return x.baris(
    `SELECT a.kode_aset, a.nama_aset, kt.nama_kategori, a.merek, a.model, a.kondisi, a.status_aset, a.penanggung_jawab, a.nilai_beli,
            COALESCE(NULLIF(a.lokasi, ''), NULLIF(CONCAT_WS(' / ', l.cabang, l.gedung, l.lantai, l.ruangan), '')) AS lokasi
       FROM aset_it a
       JOIN kategori_aset kt ON kt.id_kategori = a.id_kategori
       LEFT JOIN lokasi_aset l ON l.id_lokasi = a.id_lokasi
       ${gabung(k)}
      ORDER BY kt.nama_kategori, a.kode_aset
      LIMIT ${BATAS}`,
    k.param,
  );
}

export async function perKategori(f: FilterLaporan, x: Pelaksana = db): Promise<RowDataPacket[]> {
  const k = baru();
  cari(k, ["kt.kode_kategori", "kt.nama_kategori"], f.q);
  return x.baris(
    `SELECT kt.kode_kategori, kt.nama_kategori,
            COUNT(a.id_aset) AS total,
            COALESCE(SUM(a.kondisi = 'layak'), 0) AS layak,
            COALESCE(SUM(a.kondisi = 'tidak_layak'), 0) AS tidak_layak,
            COALESCE(SUM(a.status_aset = 'dipinjam'), 0) AS dipinjam,
            COALESCE(SUM(a.nilai_beli), 0) AS nilai_beli
       FROM kategori_aset kt
       LEFT JOIN aset_it a ON a.id_kategori = kt.id_kategori AND a.deleted_at IS NULL
       ${gabung(k)}
      GROUP BY kt.id_kategori, kt.kode_kategori, kt.nama_kategori
      ORDER BY kt.nama_kategori
      LIMIT ${BATAS}`,
    k.param,
  );
}

export async function kondisi(f: FilterLaporan, x: Pelaksana = db): Promise<RowDataPacket[]> {
  const k = baru(["a.deleted_at IS NULL"]);
  tanggal(k, "a.tanggal_input", f);
  sama(k, "a.id_kategori", f.idKategori);
  sama(k, "a.status_aset", f.status);
  sama(k, "a.kondisi", f.kondisi);
  cari(k, ["a.kode_aset", "a.nama_aset", "a.merek", "a.model", "a.keterangan_kondisi"], f.q);
  return x.baris(
    `SELECT a.kode_aset, a.nama_aset, kt.nama_kategori, a.kondisi, a.keterangan_kondisi, a.status_aset
       FROM aset_it a
       JOIN kategori_aset kt ON kt.id_kategori = a.id_kategori
       ${gabung(k)}
      ORDER BY a.kondisi DESC, kt.nama_kategori, a.kode_aset
      LIMIT ${BATAS}`,
    k.param,
  );
}

export async function perLokasi(f: FilterLaporan, x: Pelaksana = db): Promise<RowDataPacket[]> {
  const k = baru(["a.deleted_at IS NULL"]);
  sama(k, "a.id_kategori", f.idKategori);
  sama(k, "a.status_aset", f.status);
  sama(k, "a.kondisi", f.kondisi);
  const label = `COALESCE(NULLIF(CONCAT_WS(' / ', l.cabang, l.gedung, l.lantai, l.ruangan), ''), NULLIF(a.lokasi, ''), 'Tanpa lokasi')`;
  if (f.q) {
    k.where.push(`${label} LIKE ?`);
    k.param.push(polaMengandung(f.q));
  }
  return x.baris(
    `SELECT ${label} AS lokasi,
            COUNT(*) AS total,
            SUM(a.kondisi = 'layak') AS layak,
            SUM(a.kondisi = 'tidak_layak') AS tidak_layak,
            SUM(a.status_aset = 'dipinjam') AS dipinjam
       FROM aset_it a
       LEFT JOIN lokasi_aset l ON l.id_lokasi = a.id_lokasi
       ${gabung(k)}
      GROUP BY ${label}
      ORDER BY lokasi
      LIMIT ${BATAS}`,
    k.param,
  );
}

export async function penugasan(f: FilterLaporan, x: Pelaksana = db): Promise<RowDataPacket[]> {
  const k = baru(["r.jenis_aktivitas = 'penugasan'"]);
  tanggal(k, "r.created_at", f);
  sama(k, "a.id_kategori", f.idKategori);
  cari(k, ["a.kode_aset", "a.nama_aset", "CAST(r.data_lama AS CHAR)", "CAST(r.data_baru AS CHAR)"], f.q);
  // JSON null harus menjadi NULL SQL (JSON_UNQUOTE(null JSON) menghasilkan teks 'null')
  const ambil = (kolom: string, kunci: string) =>
    `IF(JSON_TYPE(JSON_EXTRACT(${kolom}, '$.${kunci}')) = 'NULL', NULL, JSON_UNQUOTE(JSON_EXTRACT(${kolom}, '$.${kunci}')))`;
  return x.baris(
    `SELECT r.created_at, a.kode_aset, a.nama_aset,
            ${ambil("r.data_lama", "penanggungJawab")} AS dari,
            ${ambil("r.data_baru", "penanggungJawab")} AS ke,
            ${ambil("r.data_baru", "catatan")} AS catatan,
            p.nama_pengguna
       FROM riwayat_aset r
       JOIN aset_it a ON a.id_aset = r.id_aset
       JOIN pengguna p ON p.id_pengguna = r.id_pengguna
       ${gabung(k)}
      ORDER BY r.id_riwayat DESC
      LIMIT ${BATAS}`,
    k.param,
  );
}

export async function peminjaman(f: FilterLaporan, x: Pelaksana = db): Promise<RowDataPacket[]> {
  const k = baru();
  tanggal(k, "m.tanggal_pinjam", f);
  sama(k, "a.id_kategori", f.idKategori);
  sama(k, "m.status", f.status);
  cari(k, ["m.nama_peminjam", "m.tujuan", "a.kode_aset", "a.nama_aset"], f.q);
  return x.baris(
    `SELECT m.tanggal_pinjam, a.kode_aset, a.nama_aset, m.nama_peminjam, m.tujuan, m.tanggal_rencana_kembali,
            m.tanggal_kembali, m.kondisi_kembali, m.status,
            (m.status = 'APPROVED' AND m.tanggal_kembali IS NULL AND m.tanggal_rencana_kembali < CURDATE()) AS terlambat
       FROM peminjaman_aset m
       JOIN aset_it a ON a.id_aset = m.id_aset
       ${gabung(k)}
      ORDER BY m.tanggal_pinjam DESC, m.id_peminjaman DESC
      LIMIT ${BATAS}`,
    k.param,
  );
}

export async function persetujuan(f: FilterLaporan, x: Pelaksana = db): Promise<RowDataPacket[]> {
  const k = baru();
  tanggal(k, "s.created_at", f);
  sama(k, "a.id_kategori", f.idKategori);
  sama(k, "s.keputusan", f.status);
  cari(k, ["m.nama_peminjam", "a.kode_aset", "a.nama_aset", "s.komentar"], f.q);
  return x.baris(
    `SELECT s.created_at, a.kode_aset, a.nama_aset, m.nama_peminjam, s.keputusan, s.komentar, p.nama_pengguna
       FROM persetujuan_peminjaman s
       JOIN peminjaman_aset m ON m.id_peminjaman = s.id_peminjaman
       JOIN aset_it a ON a.id_aset = m.id_aset
       JOIN pengguna p ON p.id_pengguna = s.id_pengguna
       ${gabung(k)}
      ORDER BY s.id_persetujuan DESC
      LIMIT ${BATAS}`,
    k.param,
  );
}

export async function pemeliharaan(f: FilterLaporan, x: Pelaksana = db): Promise<RowDataPacket[]> {
  const k = baru();
  tanggal(k, "m.tanggal_laporan", f);
  sama(k, "a.id_kategori", f.idKategori);
  sama(k, "m.status", f.status);
  cari(k, ["m.deskripsi", "a.kode_aset", "a.nama_aset"], f.q);
  return x.baris(
    `SELECT m.tanggal_laporan, a.kode_aset, a.nama_aset, m.deskripsi, m.tanggal_selesai, m.biaya, m.status, p.nama_pengguna
       FROM pemeliharaan_aset m
       JOIN aset_it a ON a.id_aset = m.id_aset
       JOIN pengguna p ON p.id_pengguna = m.id_pengguna
       ${gabung(k)}
      ORDER BY m.tanggal_laporan DESC, m.id_pemeliharaan DESC
      LIMIT ${BATAS}`,
    k.param,
  );
}

/** Mencatat pencetakan/pengunduhan laporan ke laporan_aset. */
export async function catatLaporan(d: { idPengguna: number; judul: string; filterInfo: string | null }, x: Pelaksana = db): Promise<void> {
  await x.jalankan("INSERT INTO laporan_aset (id_pengguna, judul_laporan, filter_info) VALUES (?, ?, ?)", [
    d.idPengguna,
    d.judul.slice(0, 150),
    d.filterInfo ? d.filterInfo.slice(0, 150) : null,
  ]);
}
