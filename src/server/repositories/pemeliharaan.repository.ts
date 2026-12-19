// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import type { FilterPemeliharaan, PemeliharaanDto, StatusPemeliharaan } from "@/features/pemeliharaan/types";
import { db, klausaKunci, type NilaiSql, type Pelaksana } from "@/lib/db";
import { polaMengandung } from "@/lib/utils/sql";

interface Baris extends RowDataPacket {
  id_pemeliharaan: number;
  id_aset: number;
  id_pengguna: number;
  tanggal_laporan: string;
  tanggal_selesai: string | null;
  deskripsi: string;
  biaya: string | null;
  status: StatusPemeliharaan;
  created_at: string;
  updated_at: string;
  kode_aset: string;
  nama_aset: string;
  nama_pelapor: string;
}

const SELECT = `
  SELECT m.*, a.kode_aset, a.nama_aset, p.nama_pengguna AS nama_pelapor
    FROM pemeliharaan_aset m
    JOIN aset_it a ON a.id_aset = m.id_aset
    JOIN pengguna p ON p.id_pengguna = m.id_pengguna`;

const keDto = (b: Baris): PemeliharaanDto => ({
  id: b.id_pemeliharaan,
  idAset: b.id_aset,
  kodeAset: b.kode_aset,
  namaAset: b.nama_aset,
  idPelapor: b.id_pengguna,
  pelapor: b.nama_pelapor,
  tanggalLaporan: b.tanggal_laporan,
  tanggalSelesai: b.tanggal_selesai,
  deskripsi: b.deskripsi,
  biaya: b.biaya,
  status: b.status,
  dibuat: b.created_at,
  diubah: b.updated_at,
});

export async function daftarPemeliharaan(f: FilterPemeliharaan, x: Pelaksana = db): Promise<{ data: PemeliharaanDto[]; total: number }> {
  const kondisi: string[] = ["1 = 1"];
  const param: NilaiSql[] = [];
  if (f.q) {
    kondisi.push("(m.deskripsi LIKE ? OR a.kode_aset LIKE ? OR a.nama_aset LIKE ?)");
    for (let i = 0; i < 3; i++) param.push(polaMengandung(f.q));
  }
  if (f.status) {
    kondisi.push("m.status = ?");
    param.push(f.status);
  }
  if (f.idAset) {
    kondisi.push("m.id_aset = ?");
    param.push(f.idAset);
  }
  const where = kondisi.join(" AND ");
  const hitung = await x.satu<RowDataPacket & { jumlah: number }>(
    `SELECT COUNT(*) AS jumlah FROM pemeliharaan_aset m JOIN aset_it a ON a.id_aset = m.id_aset WHERE ${where}`,
    param,
  );
  const baris = await x.baris<Baris>(`${SELECT} WHERE ${where} ORDER BY m.id_pemeliharaan DESC LIMIT ? OFFSET ?`, [...param, f.limit, f.offset]);
  return { data: baris.map(keDto), total: Number(hitung?.jumlah ?? 0) };
}

export async function ambilPemeliharaan(id: number, x: Pelaksana = db, kunci = false): Promise<PemeliharaanDto | null> {
  const b = await x.satu<Baris>(`${SELECT} WHERE m.id_pemeliharaan = ? LIMIT 1${kunci ? await klausaKunci("m", "pemeliharaan_aset") : ""}`, [id]);
  return b ? keDto(b) : null;
}

export async function tambahPemeliharaan(d: { idAset: number; idPengguna: number; tanggalLaporan: string; deskripsi: string }, x: Pelaksana): Promise<number> {
  const h = await x.jalankan(
    "INSERT INTO pemeliharaan_aset (id_aset, id_pengguna, tanggal_laporan, deskripsi, status) VALUES (?, ?, ?, ?, 'dilaporkan')",
    [d.idAset, d.idPengguna, d.tanggalLaporan, d.deskripsi],
  );
  return h.insertId;
}

export async function ubahStatusPemeliharaan(id: number, status: StatusPemeliharaan, x: Pelaksana): Promise<void> {
  await x.jalankan("UPDATE pemeliharaan_aset SET status = ? WHERE id_pemeliharaan = ?", [status, id]);
}

export async function selesaikanPemeliharaan(id: number, d: { tanggalSelesai: string; biaya: number | null }, x: Pelaksana): Promise<void> {
  await x.jalankan("UPDATE pemeliharaan_aset SET status = 'selesai', tanggal_selesai = ?, biaya = ? WHERE id_pemeliharaan = ?", [
    d.tanggalSelesai,
    d.biaya,
    id,
  ]);
}
