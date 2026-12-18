// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { db, type Pelaksana } from "@/lib/db";

export interface EntriAudit {
  idPengguna: number | null;
  aksi: string;
  entitas?: string | null;
  idEntitas?: string | null;
  detail?: Record<string, unknown> | null;
  alamatIp?: string | null;
}

/** Menulis log_audit. Berikan `tx` agar ikut dalam transaksi pemanggil. */
export async function catatAudit(e: EntriAudit, x: Pelaksana = db): Promise<void> {
  await x.jalankan(
    `INSERT INTO log_audit (id_pengguna, aksi, entitas, id_entitas, detail, alamat_ip)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      e.idPengguna,
      e.aksi,
      e.entitas ?? null,
      e.idEntitas ?? null,
      e.detail ? JSON.stringify(e.detail) : null,
      e.alamatIp ?? null,
    ],
  );
}

/**
 * Jumlah login gagal untuk satu kunci (hash username) dalam jendela waktu,
 * dihitung sejak login berhasil terakhir untuk kunci yang sama.
 */
export async function hitungGagalByKunci(kunci: string, menit: number): Promise<number> {
  const baris = await db.satu<RowDataPacket & { jumlah: number }>(
    `SELECT COUNT(*) AS jumlah
       FROM log_audit
      WHERE aksi = 'login_gagal'
        AND id_entitas = ?
        AND created_at >= NOW() - INTERVAL ? MINUTE
        AND id_log > COALESCE(
              (SELECT MAX(b.id_log) FROM log_audit b WHERE b.aksi = 'login_berhasil' AND b.id_entitas = ?),
              0)`,
    [kunci, menit, kunci],
  );
  return Number(baris?.jumlah ?? 0);
}

/** Jumlah login gagal dari satu alamat IP dalam jendela waktu. */
export async function hitungGagalByIp(alamatIp: string, menit: number): Promise<number> {
  const baris = await db.satu<RowDataPacket & { jumlah: number }>(
    `SELECT COUNT(*) AS jumlah
       FROM log_audit
      WHERE aksi = 'login_gagal'
        AND alamat_ip = ?
        AND created_at >= NOW() - INTERVAL ? MINUTE`,
    [alamatIp, menit],
  );
  return Number(baris?.jumlah ?? 0);
}

/** Jumlah catatan aksi tertentu oleh satu pengguna dalam jendela waktu (mis. untuk membatasi percobaan). */
export async function hitungAksiPengguna(idPengguna: number, aksi: string, menit: number): Promise<number> {
  const baris = await db.satu<RowDataPacket & { jumlah: number }>(
    "SELECT COUNT(*) AS jumlah FROM log_audit WHERE id_pengguna = ? AND aksi = ? AND created_at >= NOW() - INTERVAL ? MINUTE",
    [idPengguna, aksi, menit],
  );
  return Number(baris?.jumlah ?? 0);
}
