// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import type { FilterPengguna, PenggunaDto } from "@/features/pengguna/types";
import { db, type NilaiSql, type Pelaksana } from "@/lib/db";
import { polaMengandung } from "@/lib/utils/sql";
import type { Peran } from "@/types";

export interface BarisPengguna extends RowDataPacket {
  id_pengguna: number;
  nama_pengguna: string;
  username: string;
  password: string;
  role: Peran;
  aktif: number;
  deleted_at: string | null;
}

interface BarisPublik extends RowDataPacket {
  id_pengguna: number;
  nama_pengguna: string;
  username: string;
  role: Peran;
  aktif: number;
  created_at: string;
  updated_at: string;
}

const KOLOM_PUBLIK = "id_pengguna, nama_pengguna, username, role, aktif, created_at, updated_at";

const keDto = (b: BarisPublik): PenggunaDto => ({
  id: b.id_pengguna,
  nama: b.nama_pengguna,
  username: b.username,
  peran: b.role,
  aktif: b.aktif === 1,
  dibuat: b.created_at,
  diubah: b.updated_at,
});

/** Untuk login: mengembalikan juga hash password dan status akun. */
export function cariUntukLogin(username: string): Promise<BarisPengguna | null> {
  return db.satu<BarisPengguna>(
    `SELECT id_pengguna, nama_pengguna, username, password, role, aktif, deleted_at
       FROM pengguna
      WHERE username = ?
      LIMIT 1`,
    [username],
  );
}

/** Untuk validasi sesi: hanya akun aktif dan belum dihapus. Tidak mengambil password. */
export function cariAktifById(id: number): Promise<Omit<BarisPengguna, "password"> | null> {
  return db.satu<Omit<BarisPengguna, "password"> & RowDataPacket>(
    `SELECT id_pengguna, nama_pengguna, username, role, aktif, deleted_at
       FROM pengguna
      WHERE id_pengguna = ? AND aktif = 1 AND deleted_at IS NULL
      LIMIT 1`,
    [id],
  );
}

export async function daftarPengguna(f: FilterPengguna, x: Pelaksana = db): Promise<{ data: PenggunaDto[]; total: number }> {
  const kondisi = ["deleted_at IS NULL"];
  const param: NilaiSql[] = [];
  if (f.q) {
    kondisi.push("(nama_pengguna LIKE ? OR username LIKE ?)");
    param.push(polaMengandung(f.q), polaMengandung(f.q));
  }
  if (f.peran) {
    kondisi.push("role = ?");
    param.push(f.peran);
  }
  if (f.aktif !== undefined) {
    kondisi.push("aktif = ?");
    param.push(f.aktif ? 1 : 0);
  }
  const where = kondisi.join(" AND ");
  const hitung = await x.satu<RowDataPacket & { jumlah: number }>(`SELECT COUNT(*) AS jumlah FROM pengguna WHERE ${where}`, param);
  const baris = await x.baris<BarisPublik>(
    `SELECT ${KOLOM_PUBLIK} FROM pengguna WHERE ${where} ORDER BY nama_pengguna ASC, id_pengguna ASC LIMIT ? OFFSET ?`,
    [...param, f.limit, f.offset],
  );
  return { data: baris.map(keDto), total: Number(hitung?.jumlah ?? 0) };
}

/** Pengguna belum dihapus. `kunci` = SELECT ... FOR UPDATE (wajib di dalam transaksi). */
export async function ambilPengguna(id: number, x: Pelaksana = db, kunci = false): Promise<PenggunaDto | null> {
  const b = await x.satu<BarisPublik>(
    `SELECT ${KOLOM_PUBLIK} FROM pengguna WHERE id_pengguna = ? AND deleted_at IS NULL LIMIT 1${kunci ? " FOR UPDATE" : ""}`,
    [id],
  );
  return b ? keDto(b) : null;
}

/** Jumlah admin aktif selain `kecualiId`; baris dikunci agar dua perubahan bersamaan tidak saling melewati batas. */
export async function hitungAdminAktifLain(kecualiId: number, x: Pelaksana): Promise<number> {
  const baris = await x.baris(
    `SELECT id_pengguna FROM pengguna
      WHERE role = 'admin' AND aktif = 1 AND deleted_at IS NULL AND id_pengguna <> ?
      FOR UPDATE`,
    [kecualiId],
  );
  return baris.length;
}

export interface DataSimpanPengguna {
  nama: string;
  username: string;
  hashPassword: string | null;
  peran: Peran;
  aktif: boolean;
}

export async function tambahPengguna(d: DataSimpanPengguna & { hashPassword: string }, x: Pelaksana): Promise<number> {
  const h = await x.jalankan(
    "INSERT INTO pengguna (nama_pengguna, username, password, role, aktif) VALUES (?, ?, ?, ?, ?)",
    [d.nama, d.username, d.hashPassword, d.peran, d.aktif ? 1 : 0],
  );
  return h.insertId;
}

export async function ubahPengguna(id: number, d: DataSimpanPengguna, x: Pelaksana): Promise<void> {
  if (d.hashPassword) {
    await x.jalankan(
      "UPDATE pengguna SET nama_pengguna = ?, username = ?, password = ?, role = ?, aktif = ? WHERE id_pengguna = ?",
      [d.nama, d.username, d.hashPassword, d.peran, d.aktif ? 1 : 0, id],
    );
  } else {
    await x.jalankan(
      "UPDATE pengguna SET nama_pengguna = ?, username = ?, role = ?, aktif = ? WHERE id_pengguna = ?",
      [d.nama, d.username, d.peran, d.aktif ? 1 : 0, id],
    );
  }
}

/** Soft delete: akun dinonaktifkan dan ditandai terhapus; riwayat transaksinya tetap utuh. */
export async function hapusLunakPengguna(id: number, x: Pelaksana): Promise<void> {
  await x.jalankan("UPDATE pengguna SET aktif = 0, deleted_at = NOW() WHERE id_pengguna = ? AND deleted_at IS NULL", [id]);
}

/** Hash kata sandi akun aktif (hanya untuk verifikasi di service; tidak pernah dikirim ke klien). */
export async function ambilHashAktif(id: number, x: Pelaksana = db): Promise<string | null> {
  const b = await x.satu<RowDataPacket & { password: string }>(
    "SELECT password FROM pengguna WHERE id_pengguna = ? AND aktif = 1 AND deleted_at IS NULL LIMIT 1",
    [id],
  );
  return b?.password ?? null;
}

export async function ubahHashPassword(id: number, hash: string, x: Pelaksana): Promise<void> {
  await x.jalankan("UPDATE pengguna SET password = ? WHERE id_pengguna = ? AND deleted_at IS NULL", [hash, id]);
}
