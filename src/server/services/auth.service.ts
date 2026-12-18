// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";
import { AppError } from "@/lib/utils/errors";
import { logger } from "@/lib/utils/logger";
import { catatAudit, hitungGagalByIp, hitungGagalByKunci } from "@/server/repositories/audit.repository";
import { cariUntukLogin } from "@/server/repositories/pengguna.repository";
import type { PenggunaSesi } from "@/types";

export const BATAS_GAGAL_USERNAME = 5;
export const BATAS_GAGAL_IP = 20;
export const JENDELA_MENIT = 15;

export class KredensialSalahError extends AppError {
  constructor() {
    super("KREDENSIAL_SALAH", "Username atau password salah.", 401);
  }
}

export class AkunTerkunciError extends AppError {
  constructor() {
    super("TERLALU_BANYAK_PERCOBAAN", `Terlalu banyak percobaan gagal. Coba lagi dalam ${JENDELA_MENIT} menit.`, 429);
  }
}

/** Kunci percobaan: hash username (tanpa membedakan huruf besar/kecil) agar muat di log_audit.id_entitas. */
export function kunciPercobaan(username: string): string {
  return createHash("sha256").update(username.trim().toLowerCase()).digest("hex").slice(0, 40);
}

let hashPalsu: Promise<string> | undefined;
/** Hash palsu agar waktu respons sama baik username ada maupun tidak (cegah user enumeration lewat timing). */
function ambilHashPalsu(): Promise<string> {
  hashPalsu ??= bcrypt.hash("kata-sandi-palsu-untuk-menyamakan-waktu", 12);
  return hashPalsu;
}

/** Audit tidak boleh menggagalkan login; kegagalan hanya dicatat di log server. */
async function catatAmanAudit(entri: Parameters<typeof catatAudit>[0]): Promise<void> {
  try {
    await catatAudit(entri);
  } catch (error) {
    logger.error("Gagal menulis log_audit", { error, aksi: entri.aksi });
  }
}

export interface InputLogin {
  username: string;
  password: string;
  alamatIp?: string | null;
}

/**
 * Memverifikasi username + password.
 * @throws AkunTerkunciError bila terlalu banyak percobaan gagal
 * @throws KredensialSalahError untuk semua alasan gagal lain (pesan sengaja seragam)
 */
export async function verifikasiKredensial({ username, password, alamatIp }: InputLogin): Promise<PenggunaSesi> {
  const kunci = kunciPercobaan(username);

  const gagalUser = await hitungGagalByKunci(kunci, JENDELA_MENIT);
  const gagalIp = alamatIp ? await hitungGagalByIp(alamatIp, JENDELA_MENIT) : 0;
  if (gagalUser >= BATAS_GAGAL_USERNAME || gagalIp >= BATAS_GAGAL_IP) {
    await catatAmanAudit({ idPengguna: null, aksi: "login_terkunci", entitas: "pengguna", idEntitas: kunci, alamatIp: alamatIp ?? null });
    throw new AkunTerkunciError();
  }

  const pengguna = await cariUntukLogin(username.trim());
  const cocok = await bcrypt.compare(password, pengguna?.password ?? (await ambilHashPalsu()));

  let alasan: string | null = null;
  if (!pengguna) alasan = "username_tidak_ada";
  else if (!cocok) alasan = "password_salah";
  else if (pengguna.aktif !== 1) alasan = "akun_nonaktif";
  else if (pengguna.deleted_at) alasan = "akun_dihapus";

  if (alasan || !pengguna) {
    await catatAmanAudit({
      idPengguna: pengguna?.id_pengguna ?? null,
      aksi: "login_gagal",
      entitas: "pengguna",
      idEntitas: kunci,
      detail: { alasan },
      alamatIp: alamatIp ?? null,
    });
    throw new KredensialSalahError();
  }

  await catatAmanAudit({
    idPengguna: pengguna.id_pengguna,
    aksi: "login_berhasil",
    entitas: "pengguna",
    idEntitas: kunci,
    alamatIp: alamatIp ?? null,
  });

  return { id: pengguna.id_pengguna, nama: pengguna.nama_pengguna, username: pengguna.username, peran: pengguna.role };
}

export async function catatLogout(pengguna: PenggunaSesi, alamatIp?: string | null): Promise<void> {
  await catatAmanAudit({
    idPengguna: pengguna.id,
    aksi: "logout",
    entitas: "pengguna",
    idEntitas: String(pengguna.id),
    alamatIp: alamatIp ?? null,
  });
}
