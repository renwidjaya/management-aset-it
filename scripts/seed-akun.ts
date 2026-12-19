// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/**
 * Membuat akun awal (admin dan kepala cabang) dari variabel lingkungan:
 *   SEED_ADMIN_USERNAME, SEED_ADMIN_NAMA, SEED_ADMIN_PASSWORD
 *   SEED_KEPALA_USERNAME, SEED_KEPALA_NAMA, SEED_KEPALA_PASSWORD
 * Akun yang username-nya sudah ada TIDAK diubah (password lama tidak ditimpa).
 * Password tidak pernah dicetak atau disimpan selain sebagai hash bcrypt.
 *
 * Pakai: yarn db:seed-akun
 */
import bcrypt from "bcryptjs";
import { config } from "dotenv";
import mysql from "mysql2/promise";
import { z } from "zod";
import { ambilKonfigDb } from "../src/lib/config/env";
import { skemaPasswordBaru, skemaUsername } from "../src/lib/validations/pengguna";

config({ path: process.env.ENV_FILE ?? ".env", quiet: true });

const skemaAkun = (awalan: "ADMIN" | "KEPALA") =>
  z.object({
    username: skemaUsername,
    nama: z.string().trim().min(3, `SEED_${awalan}_NAMA minimal 3 karakter`).max(100),
    password: skemaPasswordBaru,
  });

function bacaAkun(awalan: "ADMIN" | "KEPALA") {
  const hasil = skemaAkun(awalan).safeParse({
    username: process.env[`SEED_${awalan}_USERNAME`],
    nama: process.env[`SEED_${awalan}_NAMA`],
    password: process.env[`SEED_${awalan}_PASSWORD`],
  });
  if (!hasil.success) {
    const rincian = hasil.error.issues.map((i) => `SEED_${awalan}_${String(i.path[0]).toUpperCase()}: ${i.message}`);
    throw new Error(`Konfigurasi akun ${awalan.toLowerCase()} tidak valid:\n  - ${rincian.join("\n  - ")}`);
  }
  return hasil.data;
}

async function utama(): Promise<void> {
  const admin = bacaAkun("ADMIN");
  const kepala = bacaAkun("KEPALA");
  if (admin.username.toLowerCase() === kepala.username.toLowerCase()) {
    throw new Error("Username admin dan kepala cabang tidak boleh sama.");
  }

  const k = ambilKonfigDb();
  const koneksi = await mysql.createConnection({
    host: k.host,
    port: k.port,
    user: k.user,
    password: k.password,
    database: k.database,
    ssl: k.ssl,
    charset: "utf8mb4",
  });
  try {
    const daftar = [
      { ...admin, role: "admin" as const },
      { ...kepala, role: "kepala_cabang" as const },
    ];
    for (const akun of daftar) {
      const hash = await bcrypt.hash(akun.password, 12);
      const [hasil] = await koneksi.query<mysql.ResultSetHeader>(
        `INSERT INTO pengguna (nama_pengguna, username, password, role, aktif)
         VALUES (?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE id_pengguna = id_pengguna`,
        [akun.nama, akun.username, hash, akun.role],
      );
      console.log(hasil.affectedRows === 1 ? `+ akun ${akun.role} "${akun.username}" dibuat` : `= akun "${akun.username}" sudah ada (tidak diubah)`);
    }
  } finally {
    await koneksi.end();
  }
}

utama().catch((error: unknown) => {
  console.error("Gagal:", error instanceof Error ? error.message : error);
  process.exit(1);
});
