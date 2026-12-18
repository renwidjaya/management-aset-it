// @copy right
// @renwidjaya
// www.renwidjaya.my.id

export type NadaNotifikasi = "peringatan" | "sukses" | "bahaya" | "info";

export interface ItemNotifikasi {
  id: string;
  judul: string;
  teks: string;
  /** Waktu kejadian (format "YYYY-MM-DD HH:mm:ss"). */
  waktu: string;
  /** Tujuan saat item diklik (path internal). */
  href: string;
  nada: NadaNotifikasi;
}

export interface DataNotifikasi {
  /** Judul daftar, mis. "Menunggu keputusan Anda". */
  judulDaftar: string;
  /** Jumlah yang perlu ditindak (dipakai lencana). */
  jumlah: number;
  item: ItemNotifikasi[];
  /** Tautan "Lihat semua". */
  hrefSemua: string;
}
