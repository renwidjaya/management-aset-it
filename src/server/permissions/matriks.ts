// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { Peran } from "@/types";

/**
 * Matriks izin terpusat (sumber kebenaran: docs/requirements.md bagian 2).
 * Fungsi murni tanpa dependensi server agar mudah dites.
 */
export const IZIN = {
  "dashboard.lihat": ["admin", "kepala_cabang"],
  "pengguna.kelola": ["admin"],
  "kategori.kelola": ["admin"],
  "lokasi.kelola": ["admin"],
  "aset.lihat": ["admin", "kepala_cabang"],
  "aset.kelola": ["admin"],
  "penugasan.kelola": ["admin"],
  "peminjaman.lihat": ["admin", "kepala_cabang"],
  "peminjaman.kelola": ["admin"],
  "persetujuan.lihat": ["kepala_cabang"],
  "persetujuan.putuskan": ["kepala_cabang"],
  "persetujuan.hapusRiwayat": ["kepala_cabang"],
  "komentar.tulis": ["admin", "kepala_cabang"],
  "pemeliharaan.lihat": ["admin", "kepala_cabang"],
  "pemeliharaan.kelola": ["admin"],
  "riwayat.lihat": ["admin", "kepala_cabang"],
  "laporan.lihat": ["admin", "kepala_cabang"],
  "laporan.cetak": ["admin", "kepala_cabang"],
  "pengaturan.profil": ["admin", "kepala_cabang"],
} as const satisfies Record<string, readonly Peran[]>;

export type Izin = keyof typeof IZIN;

export function bolehkah(peran: Peran | null | undefined, izin: Izin): boolean {
  if (!peran) return false;
  return (IZIN[izin] as readonly Peran[]).includes(peran);
}
