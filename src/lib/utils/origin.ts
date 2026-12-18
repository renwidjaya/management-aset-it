// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/**
 * True bila header Origin sama dengan salah satu host yang diizinkan. Permintaan tanpa Origin
 * (curl, server-ke-server) tidak membawa cookie peramban sehingga tidak dibatasi.
 */
export function originDiizinkan(origin: string | null, hostDiizinkan: (string | null)[]): boolean {
  if (!origin) return true;
  try {
    const host = new URL(origin).host.toLowerCase();
    return hostDiizinkan.some((h) => h !== null && h.toLowerCase() === host);
  } catch {
    return false;
  }
}
