// @copy right
// @renwidjaya
// www.renwidjaya.my.id

export type StatusPemeliharaan = "dilaporkan" | "diproses" | "selesai" | "dibatalkan";

export interface PemeliharaanDto {
  id: number;
  idAset: number;
  kodeAset: string;
  namaAset: string;
  idPelapor: number;
  pelapor: string;
  tanggalLaporan: string;
  tanggalSelesai: string | null;
  deskripsi: string;
  biaya: string | null;
  status: StatusPemeliharaan;
  dibuat: string;
  diubah: string;
}

export interface FilterPemeliharaan {
  q?: string;
  status?: StatusPemeliharaan;
  idAset?: number;
  limit: number;
  offset: number;
}

export const STATUS_AKTIF_PEMELIHARAAN: readonly StatusPemeliharaan[] = ["dilaporkan", "diproses"];
