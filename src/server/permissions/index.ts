// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import { notFound } from "next/navigation";
import { wajibLogin, wajibSesi } from "@/lib/auth/session";
import { DilarangError } from "@/lib/utils/errors";
import { bolehkah, type Izin } from "@/server/permissions/matriks";
import type { PenggunaSesi } from "@/types";

export { bolehkah, IZIN, type Izin } from "@/server/permissions/matriks";

/**
 * Pintu otorisasi untuk server action dan route handler.
 * Membaca peran dari database (bukan dari klien) lalu memeriksa matriks izin.
 * @throws TidakTerautentikasiError (401) / DilarangError (403)
 */
export async function wajibIzin(izin: Izin): Promise<PenggunaSesi> {
  const pengguna = await wajibSesi();
  if (!bolehkah(pengguna.peran, izin)) throw new DilarangError();
  return pengguna;
}

/**
 * Pintu otorisasi untuk halaman. Tanpa login -> /login; tanpa izin -> 404
 * (tidak membocorkan keberadaan halaman).
 */
export async function wajibIzinHalaman(izin: Izin): Promise<PenggunaSesi> {
  const pengguna = await wajibLogin();
  if (!bolehkah(pengguna.peran, izin)) notFound();
  return pengguna;
}
