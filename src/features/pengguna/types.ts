// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { Peran } from "@/types";

/** Data pengguna untuk UI/API. Tidak pernah memuat password. */
export interface PenggunaDto {
  id: number;
  nama: string;
  username: string;
  peran: Peran;
  aktif: boolean;
  dibuat: string;
  diubah: string;
}

export interface FilterPengguna {
  q?: string;
  peran?: Peran;
  aktif?: boolean;
  limit: number;
  offset: number;
}
