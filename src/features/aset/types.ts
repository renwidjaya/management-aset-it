// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { InputAset } from "@/lib/validations/aset";
import type { KondisiAset, StatusAset } from "@/types";

export interface AsetRingkasDto {
  id: number;
  kode: string;
  nama: string;
  idKategori: number;
  kategori: string;
  merek: string | null;
  model: string | null;
  kondisi: KondisiAset;
  status: StatusAset;
  /** Keterangan lokasi (teks); bila kosong memakai label lokasi master. */
  lokasi: string | null;
  penanggungJawab: string | null;
}

export interface AsetDetailDto extends AsetRingkasDto {
  kodeKategori: string;
  idLokasi: number | null;
  lokasiTeks: string | null;
  lokasiMaster: string | null;
  nomorSeri: string | null;
  spesifikasi: string | null;
  keteranganKondisi: string | null;
  tanggalPembelian: string | null;
  nilaiBeli: string | null;
  nilaiJual: string | null;
  masaAset: number | null;
  tanggalInput: string;
  pencatat: string;
  dibuat: string;
  diubah: string;
}

export interface FilterAset {
  q?: string;
  idKategori?: number;
  kondisi?: KondisiAset;
  status?: StatusAset;
  idLokasi?: number;
  limit: number;
  offset: number;
}

export interface RiwayatDto {
  id: number;
  aktivitas: string;
  pelaku: string;
  waktu: string;
  dataLama: Record<string, unknown> | null;
  dataBaru: Record<string, unknown> | null;
}

export const LABEL_AKTIVITAS: Record<string, string> = {
  aset_dibuat: "Aset dibuat",
  aset_diubah: "Aset diubah",
  aset_dihapus: "Aset dihapus",
  peminjaman_disetujui: "Peminjaman disetujui",
  peminjaman_dikembalikan: "Aset dikembalikan",
  penugasan: "Penugasan penanggung jawab",
  pemeliharaan: "Pemeliharaan",
};

export const LABEL_BIDANG: Record<keyof InputAset | string, string> = {
  tanggalPinjam: "Tanggal pinjam",
  tanggalRencanaKembali: "Rencana kembali",
  tahap: "Tahap",
  deskripsi: "Deskripsi",
  biaya: "Biaya",
  catatan: "Catatan",
  namaPeminjam: "Peminjam",
  tanggalKembali: "Tanggal kembali",
  kondisiKembali: "Kondisi saat kembali",
  keteranganKembali: "Keterangan",
  kodeAset: "Kode aset",
  namaAset: "Nama aset",
  idKategori: "Kategori",
  idLokasi: "Lokasi (master)",
  merek: "Merek",
  model: "Model",
  nomorSeri: "Nomor seri",
  spesifikasi: "Spesifikasi",
  kondisi: "Kondisi",
  keteranganKondisi: "Keterangan kondisi",
  lokasi: "Keterangan lokasi",
  penanggungJawab: "Penanggung jawab",
  tanggalPembelian: "Tanggal pembelian",
  nilaiBeli: "Nilai beli",
  nilaiJual: "Nilai jual",
  masaAset: "Masa aset",
  statusAset: "Status",
};
