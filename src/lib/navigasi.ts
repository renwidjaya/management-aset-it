// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { Peran } from "@/types";

export type NamaIkon =
  | "dashboard"
  | "aset"
  | "kategori"
  | "lokasi"
  | "peminjaman"
  | "persetujuan"
  | "pemeliharaan"
  | "laporan"
  | "pengguna"
  | "pengaturan";

export interface ItemNavigasi {
  href: string;
  label: string;
  ikon: NamaIkon;
  /** Peran yang boleh melihat menu. Otorisasi sebenarnya tetap di server. */
  peran: Peran[];
}

const SEMUA: Peran[] = ["admin", "kepala_cabang"];

export const NAVIGASI: ItemNavigasi[] = [
  { href: "/dashboard", label: "Dashboard", ikon: "dashboard", peran: SEMUA },
  { href: "/aset", label: "Manajemen Aset", ikon: "aset", peran: SEMUA },
  { href: "/kategori-aset", label: "Kategori Aset", ikon: "kategori", peran: ["admin"] },
  { href: "/lokasi-aset", label: "Lokasi Aset", ikon: "lokasi", peran: ["admin"] },
  { href: "/peminjaman", label: "Peminjaman", ikon: "peminjaman", peran: SEMUA },
  { href: "/persetujuan", label: "Persetujuan", ikon: "persetujuan", peran: ["kepala_cabang"] },
  { href: "/pemeliharaan", label: "Pemeliharaan", ikon: "pemeliharaan", peran: SEMUA },
  { href: "/laporan", label: "Laporan", ikon: "laporan", peran: SEMUA },
  { href: "/pengguna", label: "Pengguna", ikon: "pengguna", peran: ["admin"] },
  { href: "/pengaturan", label: "Pengaturan", ikon: "pengaturan", peran: SEMUA },
];

export function navigasiUntuk(peran: Peran): ItemNavigasi[] {
  return NAVIGASI.filter((item) => item.peran.includes(peran));
}

export const LABEL_SEGMEN: Record<string, string> = {
  dashboard: "Dashboard",
  aset: "Manajemen Aset",
  "kategori-aset": "Kategori Aset",
  "lokasi-aset": "Lokasi Aset",
  peminjaman: "Peminjaman",
  persetujuan: "Persetujuan",
  pemeliharaan: "Pemeliharaan",
  laporan: "Laporan",
  pengguna: "Pengguna",
  pengaturan: "Pengaturan",
  baru: "Baru",
  ubah: "Ubah",
};
