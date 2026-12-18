// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import type { RiwayatDto } from "@/features/aset/types";
import { db, type Pelaksana } from "@/lib/db";

export interface EntriRiwayat {
  idAset: number;
  idPengguna: number;
  jenis: string;
  dataLama?: Record<string, unknown> | null;
  dataBaru?: Record<string, unknown> | null;
}

/** riwayat_aset bersifat append-only (dijaga trigger di database). */
export async function tambahRiwayat(e: EntriRiwayat, x: Pelaksana = db): Promise<void> {
  await x.jalankan(
    "INSERT INTO riwayat_aset (id_aset, id_pengguna, jenis_aktivitas, data_lama, data_baru) VALUES (?, ?, ?, ?, ?)",
    [e.idAset, e.idPengguna, e.jenis, e.dataLama ? JSON.stringify(e.dataLama) : null, e.dataBaru ? JSON.stringify(e.dataBaru) : null],
  );
}

interface Baris extends RowDataPacket {
  id_riwayat: number;
  jenis_aktivitas: string;
  nama_pengguna: string;
  created_at: string;
  data_lama: Record<string, unknown> | string | null;
  data_baru: Record<string, unknown> | string | null;
}

/** Driver dapat mengembalikan JSON sebagai objek atau string tergantung versi; samakan menjadi objek. */
function keObjek(nilai: Baris["data_lama"]): Record<string, unknown> | null {
  if (nilai === null) return null;
  if (typeof nilai === "string") {
    try {
      return JSON.parse(nilai) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  return nilai;
}

export async function daftarRiwayatAset(idAset: number, batas = 50, x: Pelaksana = db): Promise<RiwayatDto[]> {
  const baris = await x.baris<Baris>(
    `SELECT r.id_riwayat, r.jenis_aktivitas, r.data_lama, r.data_baru, r.created_at, p.nama_pengguna
       FROM riwayat_aset r
       JOIN pengguna p ON p.id_pengguna = r.id_pengguna
      WHERE r.id_aset = ?
      ORDER BY r.id_riwayat DESC
      LIMIT ?`,
    [idAset, batas],
  );
  return baris.map((b) => ({
    id: b.id_riwayat,
    aktivitas: b.jenis_aktivitas,
    pelaku: b.nama_pengguna,
    waktu: b.created_at,
    dataLama: keObjek(b.data_lama),
    dataBaru: keObjek(b.data_baru),
  }));
}
