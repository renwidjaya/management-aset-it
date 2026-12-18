// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import type { FilterLokasi, LokasiDto } from "@/features/lokasi/types";
import { db, type NilaiSql, type Pelaksana } from "@/lib/db";
import { polaMengandung } from "@/lib/utils/sql";
import type { InputLokasi } from "@/lib/validations/lokasi";

interface Baris extends RowDataPacket {
  id_lokasi: number;
  cabang: string;
  gedung: string | null;
  lantai: string | null;
  ruangan: string | null;
  keterangan: string | null;
  jumlah_aset: number;
  created_at: string;
}

const SELECT_LOKASI = `
  SELECT l.id_lokasi, l.cabang, l.gedung, l.lantai, l.ruangan, l.keterangan, l.created_at,
         (SELECT COUNT(*) FROM aset_it a WHERE a.id_lokasi = l.id_lokasi AND a.deleted_at IS NULL) AS jumlah_aset
    FROM lokasi_aset l`;

const keDto = (b: Baris): LokasiDto => ({
  id: b.id_lokasi,
  cabang: b.cabang,
  gedung: b.gedung,
  lantai: b.lantai,
  ruangan: b.ruangan,
  keterangan: b.keterangan,
  jumlahAset: Number(b.jumlah_aset),
  dibuat: b.created_at,
});

export async function daftarLokasi(f: FilterLokasi, x: Pelaksana = db): Promise<{ data: LokasiDto[]; total: number }> {
  const kondisi: string[] = ["1 = 1"];
  const param: NilaiSql[] = [];
  if (f.q) {
    kondisi.push("(l.cabang LIKE ? OR l.gedung LIKE ? OR l.lantai LIKE ? OR l.ruangan LIKE ? OR l.keterangan LIKE ?)");
    for (let i = 0; i < 5; i++) param.push(polaMengandung(f.q));
  }
  const where = kondisi.join(" AND ");
  const hitung = await x.satu<RowDataPacket & { jumlah: number }>(`SELECT COUNT(*) AS jumlah FROM lokasi_aset l WHERE ${where}`, param);
  const baris = await x.baris<Baris>(
    `${SELECT_LOKASI} WHERE ${where} ORDER BY l.cabang ASC, l.gedung ASC, l.lantai ASC, l.ruangan ASC, l.id_lokasi ASC LIMIT ? OFFSET ?`,
    [...param, f.limit, f.offset],
  );
  return { data: baris.map(keDto), total: Number(hitung?.jumlah ?? 0) };
}

export async function ambilLokasi(id: number, x: Pelaksana = db, kunci = false): Promise<LokasiDto | null> {
  const b = await x.satu<Baris>(`${SELECT_LOKASI} WHERE l.id_lokasi = ? LIMIT 1${kunci ? " FOR UPDATE" : ""}`, [id]);
  return b ? keDto(b) : null;
}

export async function semuaLokasi(x: Pelaksana = db): Promise<LokasiDto[]> {
  const baris = await x.baris<Baris>(`${SELECT_LOKASI} ORDER BY l.cabang ASC, l.gedung ASC, l.lantai ASC, l.ruangan ASC`);
  return baris.map(keDto);
}

export async function tambahLokasi(d: InputLokasi, x: Pelaksana): Promise<number> {
  const h = await x.jalankan("INSERT INTO lokasi_aset (cabang, gedung, lantai, ruangan, keterangan) VALUES (?, ?, ?, ?, ?)", [
    d.cabang,
    d.gedung,
    d.lantai,
    d.ruangan,
    d.keterangan,
  ]);
  return h.insertId;
}

export async function ubahLokasi(id: number, d: InputLokasi, x: Pelaksana): Promise<void> {
  await x.jalankan("UPDATE lokasi_aset SET cabang = ?, gedung = ?, lantai = ?, ruangan = ?, keterangan = ? WHERE id_lokasi = ?", [
    d.cabang,
    d.gedung,
    d.lantai,
    d.ruangan,
    d.keterangan,
    id,
  ]);
}

export async function hitungSemuaAsetLokasi(id: number, x: Pelaksana): Promise<number> {
  const b = await x.satu<RowDataPacket & { jumlah: number }>("SELECT COUNT(*) AS jumlah FROM aset_it WHERE id_lokasi = ?", [id]);
  return Number(b?.jumlah ?? 0);
}

export async function hapusLokasi(id: number, x: Pelaksana): Promise<void> {
  await x.jalankan("DELETE FROM lokasi_aset WHERE id_lokasi = ?", [id]);
}
