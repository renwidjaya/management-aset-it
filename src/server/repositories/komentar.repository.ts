// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import type { KomentarDto } from "@/features/persetujuan/types";
import { db, type Pelaksana } from "@/lib/db";
import type { Peran } from "@/types";

interface Baris extends RowDataPacket {
  id_komentar: number;
  isi: string;
  created_at: string;
  nama_pengguna: string;
  role: Peran;
}

const SELECT = `
  SELECT k.id_komentar, k.isi, k.created_at, p.nama_pengguna, p.role
    FROM komentar_aset k
    JOIN pengguna p ON p.id_pengguna = k.id_pengguna`;

const keDto = (b: Baris): KomentarDto => ({ id: b.id_komentar, pengguna: b.nama_pengguna, peran: b.role, isi: b.isi, waktu: b.created_at });

export async function tambahKomentar(
  d: { idPengguna: number; idAset: number | null; idPeminjaman: number | null; isi: string },
  x: Pelaksana = db,
): Promise<number> {
  const h = await x.jalankan("INSERT INTO komentar_aset (id_pengguna, id_aset, id_peminjaman, isi) VALUES (?, ?, ?, ?)", [
    d.idPengguna,
    d.idAset,
    d.idPeminjaman,
    d.isi,
  ]);
  return h.insertId;
}

export async function daftarKomentarAset(idAset: number, batas = 100, x: Pelaksana = db): Promise<KomentarDto[]> {
  return (await x.baris<Baris>(`${SELECT} WHERE k.id_aset = ? ORDER BY k.id_komentar DESC LIMIT ?`, [idAset, batas])).map(keDto);
}

export async function daftarKomentarPeminjaman(idPeminjaman: number, batas = 100, x: Pelaksana = db): Promise<KomentarDto[]> {
  return (await x.baris<Baris>(`${SELECT} WHERE k.id_peminjaman = ? ORDER BY k.id_komentar DESC LIMIT ?`, [idPeminjaman, batas])).map(keDto);
}
