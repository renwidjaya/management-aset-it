// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import type { FilterPeminjaman, PeminjamanDto } from "@/features/peminjaman/types";
import { db, klausaKunci, type NilaiSql, type Pelaksana } from "@/lib/db";
import { polaMengandung } from "@/lib/utils/sql";
import type { InputPeminjamanUbah } from "@/lib/validations/peminjaman";
import type { KondisiAset, StatusPeminjaman } from "@/types";

interface Baris extends RowDataPacket {
  id_peminjaman: number;
  id_aset: number;
  id_pengguna: number;
  nama_peminjam: string;
  tujuan: string;
  tanggal_pinjam: string;
  tanggal_rencana_kembali: string;
  tanggal_kembali: string | null;
  kondisi_kembali: KondisiAset | null;
  keterangan_kembali: string | null;
  status: StatusPeminjaman;
  created_at: string;
  updated_at: string;
  kode_aset: string;
  nama_aset: string;
  nama_pengaju: string;
}

const SELECT = `
  SELECT m.*, a.kode_aset, a.nama_aset, p.nama_pengguna AS nama_pengaju
    FROM peminjaman_aset m
    JOIN aset_it a ON a.id_aset = m.id_aset
    JOIN pengguna p ON p.id_pengguna = m.id_pengguna`;

const keDto = (b: Baris): PeminjamanDto => ({
  id: b.id_peminjaman,
  idAset: b.id_aset,
  kodeAset: b.kode_aset,
  namaAset: b.nama_aset,
  idPengaju: b.id_pengguna,
  pengaju: b.nama_pengaju,
  namaPeminjam: b.nama_peminjam,
  tujuan: b.tujuan,
  tanggalPinjam: b.tanggal_pinjam,
  tanggalRencanaKembali: b.tanggal_rencana_kembali,
  tanggalKembali: b.tanggal_kembali,
  kondisiKembali: b.kondisi_kembali,
  keteranganKembali: b.keterangan_kembali,
  status: b.status,
  dibuat: b.created_at,
  diubah: b.updated_at,
});

export async function daftarPeminjaman(f: FilterPeminjaman, x: Pelaksana = db): Promise<{ data: PeminjamanDto[]; total: number }> {
  const kondisi: string[] = ["m.dihapus_pada IS NULL"];
  const param: NilaiSql[] = [];
  if (f.q) {
    kondisi.push("(m.nama_peminjam LIKE ? OR m.tujuan LIKE ? OR a.kode_aset LIKE ? OR a.nama_aset LIKE ?)");
    for (let i = 0; i < 4; i++) param.push(polaMengandung(f.q));
  }
  if (f.status) {
    kondisi.push("m.status = ?");
    param.push(f.status);
  }
  if (f.idAset) {
    kondisi.push("m.id_aset = ?");
    param.push(f.idAset);
  }
  if (f.berjalan) kondisi.push("m.status = 'APPROVED' AND m.tanggal_kembali IS NULL");
  const where = kondisi.join(" AND ");
  const hitung = await x.satu<RowDataPacket & { jumlah: number }>(
    `SELECT COUNT(*) AS jumlah FROM peminjaman_aset m JOIN aset_it a ON a.id_aset = m.id_aset WHERE ${where}`,
    param,
  );
  const baris = await x.baris<Baris>(`${SELECT} WHERE ${where} ORDER BY m.id_peminjaman DESC LIMIT ? OFFSET ?`, [...param, f.limit, f.offset]);
  return { data: baris.map(keDto), total: Number(hitung?.jumlah ?? 0) };
}

/** `kunci` = FOR UPDATE pada baris peminjaman (wajib di dalam transaksi). */
export async function ambilPeminjaman(id: number, x: Pelaksana = db, kunci = false): Promise<PeminjamanDto | null> {
  const b = await x.satu<Baris>(`${SELECT} WHERE m.id_peminjaman = ? LIMIT 1${kunci ? await klausaKunci("m", "peminjaman_aset") : ""}`, [id]);
  return b ? keDto(b) : null;
}

export async function tambahPeminjaman(
  d: InputPeminjamanUbah & { idAset: number; idPengguna: number },
  x: Pelaksana,
): Promise<number> {
  const h = await x.jalankan(
    `INSERT INTO peminjaman_aset (id_aset, id_pengguna, nama_peminjam, tujuan, tanggal_pinjam, tanggal_rencana_kembali, status)
     VALUES (?, ?, ?, ?, ?, ?, 'DRAFT')`,
    [d.idAset, d.idPengguna, d.namaPeminjam, d.tujuan, d.tanggalPinjam, d.tanggalRencanaKembali],
  );
  return h.insertId;
}

export async function ubahPeminjaman(id: number, d: InputPeminjamanUbah, x: Pelaksana): Promise<void> {
  await x.jalankan(
    "UPDATE peminjaman_aset SET nama_peminjam = ?, tujuan = ?, tanggal_pinjam = ?, tanggal_rencana_kembali = ? WHERE id_peminjaman = ?",
    [d.namaPeminjam, d.tujuan, d.tanggalPinjam, d.tanggalRencanaKembali, id],
  );
}

export async function ubahStatusPeminjaman(id: number, status: StatusPeminjaman, x: Pelaksana): Promise<void> {
  await x.jalankan("UPDATE peminjaman_aset SET status = ? WHERE id_peminjaman = ?", [status, id]);
}

export async function catatPengembalian(
  id: number,
  d: { tanggalKembali: string; kondisiKembali: KondisiAset; keteranganKembali: string | null },
  x: Pelaksana,
): Promise<void> {
  await x.jalankan(
    "UPDATE peminjaman_aset SET tanggal_kembali = ?, kondisi_kembali = ?, keterangan_kembali = ? WHERE id_peminjaman = ?",
    [d.tanggalKembali, d.kondisiKembali, d.kondisiKembali === "layak" ? null : d.keteranganKembali, id],
  );
}

/** Pengajuan PENDING lain untuk aset yang sama (satu aset hanya satu pengajuan menunggu). */
export async function hitungPendingLain(idAset: number, kecualiId: number, x: Pelaksana): Promise<number> {
  const b = await x.satu<RowDataPacket & { jumlah: number }>(
    "SELECT COUNT(*) AS jumlah FROM peminjaman_aset WHERE id_aset = ? AND status = 'PENDING' AND id_peminjaman <> ?",
    [idAset, kecualiId],
  );
  return Number(b?.jumlah ?? 0);
}

/** Soft delete: menyembunyikan peminjaman dari daftar. Mengembalikan false bila sudah terhapus. */
export async function tandaiPeminjamanDihapus(id: number, idPengguna: number, x: Pelaksana): Promise<boolean> {
  const h = await x.jalankan(
    "UPDATE peminjaman_aset SET dihapus_pada = NOW(), dihapus_oleh = ? WHERE id_peminjaman = ? AND dihapus_pada IS NULL",
    [idPengguna, id],
  );
  return h.affectedRows > 0;
}
