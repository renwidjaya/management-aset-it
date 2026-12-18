// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import type { FilterKategori, KategoriDto, OpsiKategori } from "@/features/kategori/types";
import { db, type NilaiSql, type Pelaksana } from "@/lib/db";
import { polaMengandung } from "@/lib/utils/sql";
import type { InputKategori } from "@/lib/validations/kategori";

interface Baris extends RowDataPacket {
  id_kategori: number;
  kode_kategori: string;
  nama_kategori: string;
  keterangan: string | null;
  jumlah_aset: number;
  created_at: string;
}

const SELECT_KATEGORI = `
  SELECT k.id_kategori, k.kode_kategori, k.nama_kategori, k.keterangan, k.created_at,
         (SELECT COUNT(*) FROM aset_it a WHERE a.id_kategori = k.id_kategori AND a.deleted_at IS NULL) AS jumlah_aset
    FROM kategori_aset k`;

const keDto = (b: Baris): KategoriDto => ({
  id: b.id_kategori,
  kode: b.kode_kategori,
  nama: b.nama_kategori,
  keterangan: b.keterangan,
  jumlahAset: Number(b.jumlah_aset),
  dibuat: b.created_at,
});

export async function daftarKategori(f: FilterKategori, x: Pelaksana = db): Promise<{ data: KategoriDto[]; total: number }> {
  const kondisi: string[] = ["1 = 1"];
  const param: NilaiSql[] = [];
  if (f.q) {
    kondisi.push("(k.kode_kategori LIKE ? OR k.nama_kategori LIKE ? OR k.keterangan LIKE ?)");
    param.push(polaMengandung(f.q), polaMengandung(f.q), polaMengandung(f.q));
  }
  const where = kondisi.join(" AND ");
  const hitung = await x.satu<RowDataPacket & { jumlah: number }>(`SELECT COUNT(*) AS jumlah FROM kategori_aset k WHERE ${where}`, param);
  const baris = await x.baris<Baris>(`${SELECT_KATEGORI} WHERE ${where} ORDER BY k.nama_kategori ASC, k.id_kategori ASC LIMIT ? OFFSET ?`, [
    ...param,
    f.limit,
    f.offset,
  ]);
  return { data: baris.map(keDto), total: Number(hitung?.jumlah ?? 0) };
}

export async function ambilKategori(id: number, x: Pelaksana = db, kunci = false): Promise<KategoriDto | null> {
  const b = await x.satu<Baris>(`${SELECT_KATEGORI} WHERE k.id_kategori = ? LIMIT 1${kunci ? " FOR UPDATE" : ""}`, [id]);
  return b ? keDto(b) : null;
}

export async function opsiKategori(x: Pelaksana = db): Promise<OpsiKategori[]> {
  const baris = await x.baris<RowDataPacket & { id_kategori: number; kode_kategori: string; nama_kategori: string }>(
    "SELECT id_kategori, kode_kategori, nama_kategori FROM kategori_aset ORDER BY nama_kategori ASC",
  );
  return baris.map((b) => ({ id: b.id_kategori, kode: b.kode_kategori, nama: b.nama_kategori }));
}

export async function tambahKategori(d: InputKategori, x: Pelaksana): Promise<number> {
  const h = await x.jalankan("INSERT INTO kategori_aset (kode_kategori, nama_kategori, keterangan) VALUES (?, ?, ?)", [
    d.kode,
    d.nama,
    d.keterangan,
  ]);
  return h.insertId;
}

export async function ubahKategori(id: number, d: InputKategori, x: Pelaksana): Promise<void> {
  await x.jalankan("UPDATE kategori_aset SET kode_kategori = ?, nama_kategori = ?, keterangan = ? WHERE id_kategori = ?", [
    d.kode,
    d.nama,
    d.keterangan,
    id,
  ]);
}

/** Semua aset (termasuk yang sudah dihapus lunak) karena FK RESTRICT tetap berlaku. */
export async function hitungSemuaAsetKategori(id: number, x: Pelaksana): Promise<number> {
  const b = await x.satu<RowDataPacket & { jumlah: number }>("SELECT COUNT(*) AS jumlah FROM aset_it WHERE id_kategori = ?", [id]);
  return Number(b?.jumlah ?? 0);
}

export async function hapusKategori(id: number, x: Pelaksana): Promise<void> {
  await x.jalankan("DELETE FROM kategori_aset WHERE id_kategori = ?", [id]);
}
