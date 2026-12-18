// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/** Menetralkan wildcard LIKE (% _ \) pada kata kunci pencarian dari pengguna. */
export function escapeLike(teks: string): string {
  return teks.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** Pola LIKE "mengandung" dari kata kunci pengguna. */
export function polaMengandung(teks: string): string {
  return `%${escapeLike(teks)}%`;
}

export function kodeErrorMysql(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null && "errno" in error) {
    const n = Number((error as { errno: unknown }).errno);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

/** ER_DUP_ENTRY: melanggar UNIQUE. */
export const adalahDuplikat = (error: unknown) => kodeErrorMysql(error) === 1062;
/** ER_ROW_IS_REFERENCED_2: baris masih dirujuk tabel lain (FK RESTRICT). */
export const adalahMasihDirujuk = (error: unknown) => kodeErrorMysql(error) === 1451;
/** ER_NO_REFERENCED_ROW_2: FK menunjuk baris yang tidak ada. */
export const adalahRujukanTidakAda = (error: unknown) => kodeErrorMysql(error) === 1452;
