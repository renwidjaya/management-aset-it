// @copy right
// @renwidjaya
// www.renwidjaya.my.id

export interface KategoriDto {
  id: number;
  kode: string;
  nama: string;
  keterangan: string | null;
  /** Jumlah aset aktif (tidak terhapus) pada kategori ini. */
  jumlahAset: number;
  dibuat: string;
}

export interface OpsiKategori {
  id: number;
  kode: string;
  nama: string;
}

export interface FilterKategori {
  q?: string;
  limit: number;
  offset: number;
}
