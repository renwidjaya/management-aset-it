// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/** Hasil server action yang aman dikirim ke klien. */
export type HasilAksi<T = undefined> =
  | { sukses: true; pesan?: string; data?: T }
  | { sukses: false; pesan: string; galat?: Record<string, string> };
