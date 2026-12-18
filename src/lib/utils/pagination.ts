// @copy right
// @renwidjaya
// www.renwidjaya.my.id

export type ParamUrl = Record<string, string | string[] | undefined>;

export const PER_HALAMAN_DEFAULT = 10;
export const PER_HALAMAN_MAKS = 100;

export function ambilString(nilai: string | string[] | undefined): string | undefined {
  const v = Array.isArray(nilai) ? nilai[0] : nilai;
  const t = v?.trim();
  return t ? t : undefined;
}

export interface Halaman {
  halaman: number;
  perHalaman: number;
  offset: number;
}

/** Membaca ?halaman= dan ?perHalaman= dengan batas aman. Nilai aneh jatuh ke default. */
export function bacaHalaman(param: ParamUrl): Halaman {
  const h = Math.floor(Number(ambilString(param.halaman)));
  const p = Math.floor(Number(ambilString(param.perHalaman)));
  const halaman = Number.isFinite(h) && h >= 1 ? Math.min(h, 1_000_000) : 1;
  const perHalaman = Number.isFinite(p) && p >= 1 ? Math.min(p, PER_HALAMAN_MAKS) : PER_HALAMAN_DEFAULT;
  return { halaman, perHalaman, offset: (halaman - 1) * perHalaman };
}

/** Memilih nilai dari daftar putih; selain itu undefined. */
export function pilihDari<T extends string>(nilai: string | undefined, daftar: readonly T[]): T | undefined {
  return daftar.find((d) => d === nilai);
}

/** Memastikan id positif dari string URL; selain itu null. */
export function bacaId(nilai: string | undefined): number | null {
  if (!nilai || !/^\d{1,10}$/.test(nilai)) return null;
  const n = Number(nilai);
  return n > 0 && n <= 2_147_483_647 ? n : null;
}
