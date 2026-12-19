// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { labelLokasi } from "@/features/lokasi/types";
import type { AsetDetailDto, AsetRingkasDto, FilterAset } from "@/features/aset/types";
import { db, klausaKunci, type NilaiSql, type Pelaksana } from "@/lib/db";
import { polaMengandung } from "@/lib/utils/sql";
import type { InputAset } from "@/lib/validations/aset";
import type { KondisiAset, StatusAset } from "@/types";

interface BarisAset extends RowDataPacket {
  id_aset: number;
  id_kategori: number;
  id_pengguna: number;
  id_lokasi: number | null;
  kode_aset: string;
  nama_aset: string;
  merek: string | null;
  model: string | null;
  nomor_seri: string | null;
  spesifikasi: string | null;
  kondisi: KondisiAset;
  keterangan_kondisi: string | null;
  lokasi: string | null;
  penanggung_jawab: string | null;
  tanggal_pembelian: string | null;
  nilai_beli: string | null;
  nilai_jual: string | null;
  masa_aset: number | null;
  status_aset: StatusAset;
  tanggal_input: string;
  created_at: string;
  updated_at: string;
  kode_kategori: string;
  nama_kategori: string;
  cabang: string | null;
  gedung: string | null;
  lantai: string | null;
  ruangan: string | null;
  nama_pencatat: string;
}

const SELECT_ASET = `
  SELECT a.*, k.kode_kategori, k.nama_kategori, l.cabang, l.gedung, l.lantai, l.ruangan, p.nama_pengguna AS nama_pencatat
    FROM aset_it a
    JOIN kategori_aset k ON k.id_kategori = a.id_kategori
    LEFT JOIN lokasi_aset l ON l.id_lokasi = a.id_lokasi
    JOIN pengguna p ON p.id_pengguna = a.id_pengguna`;

function lokasiMaster(b: BarisAset): string | null {
  return b.cabang ? labelLokasi({ cabang: b.cabang, gedung: b.gedung, lantai: b.lantai, ruangan: b.ruangan }) : null;
}

const keRingkas = (b: BarisAset): AsetRingkasDto => ({
  id: b.id_aset,
  kode: b.kode_aset,
  nama: b.nama_aset,
  idKategori: b.id_kategori,
  kategori: b.nama_kategori,
  merek: b.merek,
  model: b.model,
  kondisi: b.kondisi,
  status: b.status_aset,
  lokasi: b.lokasi ?? lokasiMaster(b),
  penanggungJawab: b.penanggung_jawab,
});

const keDetail = (b: BarisAset): AsetDetailDto => ({
  ...keRingkas(b),
  kodeKategori: b.kode_kategori,
  idLokasi: b.id_lokasi,
  lokasiTeks: b.lokasi,
  lokasiMaster: lokasiMaster(b),
  nomorSeri: b.nomor_seri,
  spesifikasi: b.spesifikasi,
  keteranganKondisi: b.keterangan_kondisi,
  tanggalPembelian: b.tanggal_pembelian,
  nilaiBeli: b.nilai_beli,
  nilaiJual: b.nilai_jual,
  masaAset: b.masa_aset,
  tanggalInput: b.tanggal_input,
  pencatat: b.nama_pencatat,
  dibuat: b.created_at,
  diubah: b.updated_at,
});

/** Daftar aset (tidak termasuk yang dihapus lunak). Semua nilai filter lewat placeholder. */
export async function daftarAset(f: FilterAset, x: Pelaksana = db): Promise<{ data: AsetRingkasDto[]; total: number }> {
  const kondisi: string[] = ["a.deleted_at IS NULL"];
  const param: NilaiSql[] = [];
  if (f.q) {
    kondisi.push(
      `(a.kode_aset LIKE ? OR a.nama_aset LIKE ? OR a.merek LIKE ? OR a.model LIKE ? OR a.nomor_seri LIKE ?
        OR a.penanggung_jawab LIKE ? OR a.lokasi LIKE ? OR k.nama_kategori LIKE ?)`,
    );
    for (let i = 0; i < 8; i++) param.push(polaMengandung(f.q));
  }
  if (f.idKategori) {
    kondisi.push("a.id_kategori = ?");
    param.push(f.idKategori);
  }
  if (f.idLokasi) {
    kondisi.push("a.id_lokasi = ?");
    param.push(f.idLokasi);
  }
  if (f.kondisi) {
    kondisi.push("a.kondisi = ?");
    param.push(f.kondisi);
  }
  if (f.status) {
    kondisi.push("a.status_aset = ?");
    param.push(f.status);
  }
  const where = kondisi.join(" AND ");
  const hitung = await x.satu<RowDataPacket & { jumlah: number }>(
    `SELECT COUNT(*) AS jumlah FROM aset_it a JOIN kategori_aset k ON k.id_kategori = a.id_kategori WHERE ${where}`,
    param,
  );
  const baris = await x.baris<BarisAset>(`${SELECT_ASET} WHERE ${where} ORDER BY a.id_aset DESC LIMIT ? OFFSET ?`, [...param, f.limit, f.offset]);
  return { data: baris.map(keRingkas), total: Number(hitung?.jumlah ?? 0) };
}

/** `kunci` = FOR UPDATE hanya pada baris aset (wajib di dalam transaksi). */
export async function ambilAset(id: number, x: Pelaksana = db, kunci = false): Promise<AsetDetailDto | null> {
  const b = await x.satu<BarisAset>(`${SELECT_ASET} WHERE a.id_aset = ? AND a.deleted_at IS NULL LIMIT 1${kunci ? await klausaKunci("a", "aset_it") : ""}`, [id]);
  return b ? keDetail(b) : null;
}

export async function kategoriAda(id: number, x: Pelaksana): Promise<boolean> {
  return (await x.satu("SELECT 1 AS ada FROM kategori_aset WHERE id_kategori = ?", [id])) !== null;
}

export async function lokasiAda(id: number, x: Pelaksana): Promise<boolean> {
  return (await x.satu("SELECT 1 AS ada FROM lokasi_aset WHERE id_lokasi = ?", [id])) !== null;
}

export async function tambahAset(d: InputAset & { idPengguna: number }, x: Pelaksana): Promise<number> {
  const h = await x.jalankan(
    `INSERT INTO aset_it
       (id_kategori, id_pengguna, id_lokasi, kode_aset, nama_aset, merek, model, nomor_seri, spesifikasi, kondisi,
        keterangan_kondisi, lokasi, penanggung_jawab, tanggal_pembelian, nilai_beli, nilai_jual, masa_aset, status_aset, tanggal_input)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE())`,
    [
      d.idKategori, d.idPengguna, d.idLokasi, d.kodeAset, d.namaAset, d.merek, d.model, d.nomorSeri, d.spesifikasi, d.kondisi,
      d.keteranganKondisi, d.lokasi, d.penanggungJawab, d.tanggalPembelian, d.nilaiBeli, d.nilaiJual, d.masaAset, d.statusAset,
    ],
  );
  return h.insertId;
}

export async function ubahAset(id: number, d: InputAset, x: Pelaksana): Promise<void> {
  await x.jalankan(
    `UPDATE aset_it SET
       id_kategori = ?, id_lokasi = ?, kode_aset = ?, nama_aset = ?, merek = ?, model = ?, nomor_seri = ?, spesifikasi = ?,
       kondisi = ?, keterangan_kondisi = ?, lokasi = ?, penanggung_jawab = ?, tanggal_pembelian = ?, nilai_beli = ?,
       nilai_jual = ?, masa_aset = ?, status_aset = ?
     WHERE id_aset = ? AND deleted_at IS NULL`,
    [
      d.idKategori, d.idLokasi, d.kodeAset, d.namaAset, d.merek, d.model, d.nomorSeri, d.spesifikasi,
      d.kondisi, d.keteranganKondisi, d.lokasi, d.penanggungJawab, d.tanggalPembelian, d.nilaiBeli,
      d.nilaiJual, d.masaAset, d.statusAset, id,
    ],
  );
}

/** Pengajuan/peminjaman yang belum selesai (menghalangi penghapusan aset). */
export async function hitungTransaksiAktif(idAset: number, x: Pelaksana): Promise<number> {
  const b = await x.satu<RowDataPacket & { jumlah: number }>(
    `SELECT COUNT(*) AS jumlah FROM peminjaman_aset
      WHERE id_aset = ?
        AND (status IN ('DRAFT','PENDING','REVISION_REQUESTED') OR (status = 'APPROVED' AND tanggal_kembali IS NULL))`,
    [idAset],
  );
  return Number(b?.jumlah ?? 0);
}

/** Soft delete: baris dan riwayatnya tetap ada. */
export async function hapusLunakAset(id: number, x: Pelaksana): Promise<void> {
  await x.jalankan("UPDATE aset_it SET deleted_at = NOW() WHERE id_aset = ? AND deleted_at IS NULL", [id]);
}

/** Status operasional dikelola alur peminjaman/pemeliharaan (selalu di dalam transaksi). */
export async function ubahStatusAset(id: number, status: StatusAset, x: Pelaksana): Promise<void> {
  await x.jalankan("UPDATE aset_it SET status_aset = ? WHERE id_aset = ? AND deleted_at IS NULL", [status, id]);
}

export async function ubahKondisiAset(id: number, kondisi: KondisiAset, keterangan: string | null, x: Pelaksana): Promise<void> {
  await x.jalankan("UPDATE aset_it SET kondisi = ?, keterangan_kondisi = ? WHERE id_aset = ? AND deleted_at IS NULL", [
    kondisi,
    kondisi === "layak" ? null : keterangan,
    id,
  ]);
}

export async function ubahPenanggungJawab(id: number, nama: string, x: Pelaksana): Promise<void> {
  await x.jalankan("UPDATE aset_it SET penanggung_jawab = ? WHERE id_aset = ? AND deleted_at IS NULL", [nama, id]);
}

/** Pemeliharaan yang belum selesai (menghalangi penghapusan aset). */
export async function hitungPemeliharaanAktif(idAset: number, x: Pelaksana): Promise<number> {
  const b = await x.satu<RowDataPacket & { jumlah: number }>(
    "SELECT COUNT(*) AS jumlah FROM pemeliharaan_aset WHERE id_aset = ? AND status IN ('dilaporkan','diproses')",
    [idAset],
  );
  return Number(b?.jumlah ?? 0);
}
