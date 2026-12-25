// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { KondisiAset, StatusPeminjaman } from "@/types";

export interface PeminjamanDto {
  id: number;
  idAset: number;
  kodeAset: string;
  namaAset: string;
  idPengaju: number;
  pengaju: string;
  namaPeminjam: string;
  tujuan: string;
  tanggalPinjam: string;
  tanggalRencanaKembali: string;
  tanggalKembali: string | null;
  kondisiKembali: KondisiAset | null;
  keteranganKembali: string | null;
  status: StatusPeminjaman;
  dibuat: string;
  diubah: string;
}

export interface FilterPeminjaman {
  q?: string;
  status?: StatusPeminjaman;
  idAset?: number;
  /** Disetujui tetapi belum dikembalikan. */
  berjalan?: boolean;
  limit: number;
  offset: number;
}

/** Status yang masih boleh diubah isinya oleh Admin. */
export const STATUS_BISA_DIUBAH: readonly StatusPeminjaman[] = ["DRAFT", "REVISION_REQUESTED"];
export const STATUS_BISA_DIBATALKAN: readonly StatusPeminjaman[] = ["DRAFT", "PENDING", "REVISION_REQUESTED"];

/** Semua peminjaman boleh dihapus dari daftar, kecuali yang sedang diproses (menunggu persetujuan). */
export function dapatDihapus(p: Pick<PeminjamanDto, "status">): boolean {
  return p.status !== "PENDING";
}

/** Disetujui tetapi aset belum kembali: menghapusnya juga membebaskan aset. */
export function masihDipinjam(p: Pick<PeminjamanDto, "status" | "tanggalKembali">): boolean {
  return p.status === "APPROVED" && p.tanggalKembali === null;
}

/** Peminjaman disetujui, belum dikembalikan, dan lewat tanggal rencana kembali. */
export function terlambat(p: Pick<PeminjamanDto, "status" | "tanggalKembali" | "tanggalRencanaKembali">, hariIni: string): boolean {
  return p.status === "APPROVED" && p.tanggalKembali === null && p.tanggalRencanaKembali < hariIni;
}
