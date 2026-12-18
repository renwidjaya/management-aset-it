// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use server";

import { AuthError } from "next-auth";
import { headers } from "next/headers";
import type { HasilMasuk } from "@/features/auth/types";
import { signIn, signOut } from "@/lib/auth";
import { ambilSesi } from "@/lib/auth/session";
import { amankanTujuan, skemaLogin } from "@/lib/validations/auth";
import { logger } from "@/lib/utils/logger";
import { catatLogout } from "@/server/services/auth.service";

const PESAN_GAGAL = "Username atau password salah.";
const PESAN_TERKUNCI = "Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.";
const PESAN_SISTEM = "Tidak dapat memproses login saat ini. Coba lagi beberapa saat.";

export async function masuk(input: { username: string; password: string; callbackUrl?: string }): Promise<HasilMasuk> {
  const hasil = skemaLogin.safeParse(input);
  if (!hasil.success) return { sukses: false, pesan: PESAN_GAGAL };

  try {
    await signIn("credentials", { ...hasil.data, redirect: false });
    return { sukses: true, tujuan: amankanTujuan(input.callbackUrl) };
  } catch (error) {
    if (error instanceof AuthError) {
      const kode = (error as AuthError & { code?: string }).code;
      return { sukses: false, pesan: kode === "terkunci" ? PESAN_TERKUNCI : PESAN_GAGAL };
    }
    logger.error("Login gagal karena kesalahan sistem", { error });
    return { sukses: false, pesan: PESAN_SISTEM };
  }
}

export async function keluar(): Promise<void> {
  const pengguna = await ambilSesi();
  if (pengguna) {
    const h = await headers();
    await catatLogout(pengguna, h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null);
  }
  await signOut({ redirectTo: "/login" });
}
