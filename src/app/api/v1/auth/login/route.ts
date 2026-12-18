// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { AuthError } from "next-auth";
import { NextResponse } from "next/server";
import { signIn } from "@/lib/auth";
import { gagal, sukses } from "@/lib/utils/api-response";
import { ValidasiError } from "@/lib/utils/errors";
import { skemaLogin } from "@/lib/validations/auth";

export const dynamic = "force-dynamic";

function galatLogin(status: number, kode: string, pesan: string) {
  return NextResponse.json({ sukses: false, error: { kode, pesan } }, { status });
}

/** POST /api/v1/auth/login  { username, password } -> cookie sesi httpOnly */
export async function POST(request: Request) {
  try {
    const badan: unknown = await request.json().catch(() => null);
    const hasil = skemaLogin.safeParse(badan);
    if (!hasil.success) throw new ValidasiError("Username dan password wajib diisi.");

    try {
      await signIn("credentials", { ...hasil.data, redirect: false });
    } catch (error) {
      if (error instanceof AuthError) {
        const kode = (error as AuthError & { code?: string }).code;
        return kode === "terkunci"
          ? galatLogin(429, "TERLALU_BANYAK_PERCOBAAN", "Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.")
          : galatLogin(401, "KREDENSIAL_SALAH", "Username atau password salah.");
      }
      throw error;
    }
    return sukses({ pesan: "Login berhasil." });
  } catch (error) {
    return gagal(error);
  }
}
