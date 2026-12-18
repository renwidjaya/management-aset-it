// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import bcrypt from "bcryptjs";
import { denganTransaksi } from "@/lib/db";
import { KonflikError, TidakDitemukanError, ValidasiError } from "@/lib/utils/errors";
import type { InputGantiPassword } from "@/lib/validations/profil";
import { catatAudit, hitungAksiPengguna } from "@/server/repositories/audit.repository";
import * as repo from "@/server/repositories/pengguna.repository";
import type { PenggunaSesi } from "@/types";

const BCRYPT_COST = 12;
const BATAS_GAGAL = 5;
const JENDELA_MENIT = 15;

/**
 * Mengganti kata sandi akun sendiri. Kata sandi lama wajib benar (melindungi dari sesi yang
 * dibiarkan terbuka), percobaan salah dibatasi, dan setiap hasil dicatat di log_audit.
 */
export async function gantiPasswordSendiri(aktor: PenggunaSesi, input: InputGantiPassword): Promise<void> {
  if ((await hitungAksiPengguna(aktor.id, "ganti_password_gagal", JENDELA_MENIT)) >= BATAS_GAGAL) {
    throw new KonflikError(`Terlalu banyak percobaan gagal. Coba lagi dalam ${JENDELA_MENIT} menit.`);
  }
  const hashLama = await repo.ambilHashAktif(aktor.id);
  if (!hashLama) throw new TidakDitemukanError("Akun tidak ditemukan.");

  if (!(await bcrypt.compare(input.passwordLama, hashLama))) {
    // Ditulis di luar transaksi agar catatan gagal tetap tersimpan
    await catatAudit({ idPengguna: aktor.id, aksi: "ganti_password_gagal", entitas: "pengguna", idEntitas: String(aktor.id) });
    throw new ValidasiError("Kata sandi saat ini salah.");
  }

  const hashBaru = await bcrypt.hash(input.passwordBaru, BCRYPT_COST);
  await denganTransaksi(async (tx) => {
    await repo.ubahHashPassword(aktor.id, hashBaru, tx);
    await catatAudit({ idPengguna: aktor.id, aksi: "password_diganti", entitas: "pengguna", idEntitas: String(aktor.id) }, tx);
  });
}
