// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { Peran } from "@/types";

export type Keputusan = "APPROVED" | "REJECTED" | "REVISION_REQUESTED";

export interface PersetujuanDto {
  id: number;
  idPeminjaman: number;
  pemutus: string;
  keputusan: Keputusan;
  komentar: string | null;
  waktu: string;
}

/** Keputusan beserta pengajuannya, untuk halaman riwayat persetujuan. */
export interface KeputusanTerbaruDto extends PersetujuanDto {
  kodeAset: string;
  namaAset: string;
  namaPeminjam: string;
}

export interface KomentarDto {
  id: number;
  pengguna: string;
  peran: Peran;
  isi: string;
  waktu: string;
}
