// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { TidakTerautentikasiError } from "@/lib/utils/errors";
import { cariAktifById } from "@/server/repositories/pengguna.repository";
import type { PenggunaSesi } from "@/types";

/**
 * Pengguna saat ini. Cookie sesi hanya dipakai untuk mengetahui id; data pengguna,
 * peran, dan status aktif SELALU dibaca ulang dari database sehingga akun yang
 * dinonaktifkan atau diubah perannya langsung berlaku tanpa menunggu token kedaluwarsa.
 */
export const ambilSesi = cache(async (): Promise<PenggunaSesi | null> => {
  const sesi = await auth();
  const id = Number(sesi?.user?.id);
  if (!Number.isInteger(id) || id <= 0) return null;
  const pengguna = await cariAktifById(id);
  if (!pengguna) return null;
  return { id: pengguna.id_pengguna, nama: pengguna.nama_pengguna, username: pengguna.username, peran: pengguna.role };
});

/** Untuk halaman (Server Component): tanpa sesi -> arahkan ke /login. */
export async function wajibLogin(): Promise<PenggunaSesi> {
  const pengguna = await ambilSesi();
  if (!pengguna) redirect("/login");
  return pengguna;
}

/** Untuk server action dan route handler: tanpa sesi -> 401. */
export async function wajibSesi(): Promise<PenggunaSesi> {
  const pengguna = await ambilSesi();
  if (!pengguna) throw new TidakTerautentikasiError();
  return pengguna;
}
