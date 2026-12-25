// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import type { KeputusanTerbaruDto, Keputusan, PersetujuanDto } from "@/features/persetujuan/types";
import { db, type Pelaksana } from "@/lib/db";

interface Baris extends RowDataPacket {
  id_persetujuan: number;
  id_peminjaman: number;
  keputusan: Keputusan;
  komentar: string | null;
  created_at: string;
  nama_pengguna: string;
}

const keDto = (b: Baris): PersetujuanDto => ({
  id: b.id_persetujuan,
  idPeminjaman: b.id_peminjaman,
  pemutus: b.nama_pengguna,
  keputusan: b.keputusan,
  komentar: b.komentar,
  waktu: b.created_at,
});

/** persetujuan_peminjaman bersifat append-only (dijaga trigger di database). */
export async function tambahPersetujuan(
  d: { idPeminjaman: number; idPengguna: number; keputusan: Keputusan; komentar: string | null },
  x: Pelaksana,
): Promise<number> {
  const h = await x.jalankan("INSERT INTO persetujuan_peminjaman (id_peminjaman, id_pengguna, keputusan, komentar) VALUES (?, ?, ?, ?)", [
    d.idPeminjaman,
    d.idPengguna,
    d.keputusan,
    d.komentar,
  ]);
  return h.insertId;
}

export async function daftarPersetujuan(idPeminjaman: number, x: Pelaksana = db): Promise<PersetujuanDto[]> {
  const baris = await x.baris<Baris>(
    `SELECT s.*, p.nama_pengguna
       FROM persetujuan_peminjaman s
       JOIN pengguna p ON p.id_pengguna = s.id_pengguna
      WHERE s.id_peminjaman = ?
      ORDER BY s.id_persetujuan DESC`,
    [idPeminjaman],
  );
  return baris.map(keDto);
}

export async function daftarKeputusanTerbaru(batas: number, x: Pelaksana = db): Promise<KeputusanTerbaruDto[]> {
  const baris = await x.baris<Baris & { kode_aset: string; nama_aset: string; nama_peminjam: string }>(
    `SELECT s.*, p.nama_pengguna, a.kode_aset, a.nama_aset, m.nama_peminjam
       FROM persetujuan_peminjaman s
       JOIN pengguna p ON p.id_pengguna = s.id_pengguna
       JOIN peminjaman_aset m ON m.id_peminjaman = s.id_peminjaman
       JOIN aset_it a ON a.id_aset = m.id_aset
      WHERE s.disembunyikan_pada IS NULL AND m.dihapus_pada IS NULL
      ORDER BY s.id_persetujuan DESC
      LIMIT ?`,
    [batas],
  );
  return baris.map((b) => ({ ...keDto(b), kodeAset: b.kode_aset, namaAset: b.nama_aset, namaPeminjam: b.nama_peminjam }));
}

/**
 * Menyembunyikan satu keputusan dari daftar "Keputusan terbaru". Baris tidak dihapus (append-only);
 * hanya penanda yang diisi. Mengembalikan false bila tidak ada / sudah disembunyikan.
 */
export async function sembunyikanKeputusan(id: number, idPengguna: number, x: Pelaksana = db): Promise<boolean> {
  const h = await x.jalankan(
    "UPDATE persetujuan_peminjaman SET disembunyikan_pada = NOW(), disembunyikan_oleh = ? WHERE id_persetujuan = ? AND disembunyikan_pada IS NULL",
    [idPengguna, id],
  );
  return h.affectedRows > 0;
}
