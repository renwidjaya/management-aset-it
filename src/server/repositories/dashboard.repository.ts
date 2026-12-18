// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import type { AktivitasTerbaru, DistribusiKategori, RingkasanDashboard } from "@/features/dashboard/types";
import { db, type Pelaksana } from "@/lib/db";

export async function ambilRingkasan(x: Pelaksana = db): Promise<RingkasanDashboard> {
  const a = await x.satu<RowDataPacket>(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(kondisi = 'layak'), 0) AS layak,
            COALESCE(SUM(kondisi = 'tidak_layak'), 0) AS tidak_layak,
            COALESCE(SUM(status_aset = 'tersedia'), 0) AS tersedia,
            COALESCE(SUM(status_aset = 'dipinjam'), 0) AS dipinjam,
            COALESCE(SUM(status_aset = 'pemeliharaan'), 0) AS pemeliharaan,
            COALESCE(SUM(status_aset = 'nonaktif'), 0) AS nonaktif
       FROM aset_it WHERE deleted_at IS NULL`,
  );
  const k = await x.satu<RowDataPacket>("SELECT COUNT(*) AS total FROM kategori_aset");
  const p = await x.satu<RowDataPacket>(
    `SELECT COALESCE(SUM(status = 'PENDING'), 0) AS menunggu,
            COALESCE(SUM(status = 'APPROVED' AND tanggal_kembali IS NULL AND tanggal_rencana_kembali < CURDATE()), 0) AS terlambat
       FROM peminjaman_aset`,
  );
  const m = await x.satu<RowDataPacket>("SELECT COUNT(*) AS total FROM pemeliharaan_aset WHERE status IN ('dilaporkan','diproses')");
  return {
    totalAset: Number(a?.total ?? 0),
    totalKategori: Number(k?.total ?? 0),
    layak: Number(a?.layak ?? 0),
    tidakLayak: Number(a?.tidak_layak ?? 0),
    tersedia: Number(a?.tersedia ?? 0),
    dipinjam: Number(a?.dipinjam ?? 0),
    pemeliharaan: Number(a?.pemeliharaan ?? 0),
    nonaktif: Number(a?.nonaktif ?? 0),
    menunggu: Number(p?.menunggu ?? 0),
    terlambat: Number(p?.terlambat ?? 0),
    pemeliharaanAktif: Number(m?.total ?? 0),
  };
}

/** Termasuk kategori tanpa aset (jumlah 0). */
export async function distribusiKategori(x: Pelaksana = db): Promise<DistribusiKategori[]> {
  const baris = await x.baris<RowDataPacket>(
    `SELECT k.id_kategori, k.nama_kategori, COUNT(a.id_aset) AS jumlah
       FROM kategori_aset k
       LEFT JOIN aset_it a ON a.id_kategori = k.id_kategori AND a.deleted_at IS NULL
      GROUP BY k.id_kategori, k.nama_kategori
      ORDER BY jumlah DESC, k.nama_kategori ASC`,
  );
  return baris.map((b) => ({ id: b.id_kategori, nama: b.nama_kategori, jumlah: Number(b.jumlah) }));
}

export async function aktivitasTerbaru(batas: number, x: Pelaksana = db): Promise<AktivitasTerbaru[]> {
  const baris = await x.baris<RowDataPacket>(
    `SELECT r.id_riwayat, r.id_aset, r.jenis_aktivitas, r.created_at, a.kode_aset, a.nama_aset, p.nama_pengguna
       FROM riwayat_aset r
       JOIN aset_it a ON a.id_aset = r.id_aset
       JOIN pengguna p ON p.id_pengguna = r.id_pengguna
      WHERE a.deleted_at IS NULL
      ORDER BY r.id_riwayat DESC
      LIMIT ?`,
    [batas],
  );
  return baris.map((b) => ({
    id: Number(b.id_riwayat),
    idAset: b.id_aset,
    kodeAset: b.kode_aset,
    namaAset: b.nama_aset,
    aktivitas: b.jenis_aktivitas,
    pelaku: b.nama_pengguna,
    waktu: b.created_at,
  }));
}

export async function hitungMenunggu(x: Pelaksana = db): Promise<number> {
  const b = await x.satu<RowDataPacket>("SELECT COUNT(*) AS total FROM peminjaman_aset WHERE status = 'PENDING'");
  return Number(b?.total ?? 0);
}
