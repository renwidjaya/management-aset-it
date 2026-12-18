// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { z } from "zod";

/** Validasi form login. Aturan password lengkap hanya berlaku saat membuat/mengubah password. */
export const skemaLogin = z.object({
  username: z.string().trim().min(1, "Username wajib diisi.").max(50, "Username maksimal 50 karakter."),
  password: z.string().min(1, "Password wajib diisi.").max(128, "Password terlalu panjang."),
});

export type NilaiLogin = z.infer<typeof skemaLogin>;

/** Hanya path internal yang boleh dipakai sebagai tujuan setelah login (cegah open redirect). */
export function amankanTujuan(tujuan: string | null | undefined, cadangan = "/dashboard"): string {
  if (!tujuan) return cadangan;
  if (!tujuan.startsWith("/") || tujuan.startsWith("//") || tujuan.startsWith("/\\")) return cadangan;
  if (tujuan.startsWith("/login") || tujuan.startsWith("/api/")) return cadangan;
  return tujuan;
}
