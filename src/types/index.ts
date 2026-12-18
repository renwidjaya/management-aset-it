// @copy right
// @renwidjaya
// www.renwidjaya.my.id

export type Peran = "admin" | "kepala_cabang";

export type KondisiAset = "layak" | "tidak_layak";
export type StatusAset = "tersedia" | "dipinjam" | "pemeliharaan" | "nonaktif";
export type StatusPeminjaman =
  | "DRAFT"
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "REVISION_REQUESTED"
  | "CANCELLED";

export interface PenggunaSesi {
  id: number;
  nama: string;
  username: string;
  peran: Peran;
}
