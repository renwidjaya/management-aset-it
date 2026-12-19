// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import mysql, {
  type Pool,
  type PoolConnection,
  type ResultSetHeader,
  type RowDataPacket,
} from "mysql2/promise";
import { ambilKonfigDb } from "@/lib/config/env";
import { logger } from "@/lib/utils/logger";

/**
 * Akses database dengan SQL mentah (tanpa ORM).
 * ATURAN: nilai dari pengguna SELALU lewat placeholder `?`, tidak pernah
 * disambung ke string SQL. Nama tabel/kolom dinamis harus dari daftar putih.
 */

export type NilaiSql = string | number | boolean | Date | null | Buffer | NilaiSql[];
export type ParamSql = NilaiSql[] | Record<string, NilaiSql>;

export interface Pelaksana {
  /** SELECT banyak baris. */
  baris<T extends RowDataPacket>(sql: string, param?: ParamSql): Promise<T[]>;
  /** SELECT satu baris (atau null). */
  satu<T extends RowDataPacket>(sql: string, param?: ParamSql): Promise<T | null>;
  /** INSERT/UPDATE/DELETE. */
  jalankan(sql: string, param?: ParamSql): Promise<ResultSetHeader>;
}

const global_ = globalThis as unknown as { __poolDb?: Pool };

function buatPool(): Pool {
  const k = ambilKonfigDb();
  const pool = mysql.createPool({
    host: k.host,
    port: k.port,
    user: k.user,
    password: k.password,
    database: k.database,
    ssl: k.ssl,
    connectionLimit: k.batasKoneksi,
    waitForConnections: true,
    charset: "utf8mb4",
    dateStrings: true, // DATE/DATETIME sebagai string, hindari pergeseran zona waktu
    namedPlaceholders: true,
  });
  pool.pool.on("connection", (koneksi) => {
    koneksi.query("SET time_zone = ?", [k.timezone]);
  });
  logger.info("Pool database dibuat", { host: k.host, port: k.port, database: k.database });
  return pool;
}

export function getPool(): Pool {
  // disimpan di globalThis agar tidak membuat pool baru tiap hot-reload saat development
  if (!global_.__poolDb) global_.__poolDb = buatPool();
  return global_.__poolDb;
}

function buatPelaksana(sumber: Pool | PoolConnection): Pelaksana {
  async function baris<T extends RowDataPacket>(sql: string, param?: ParamSql): Promise<T[]> {
    const [hasil] = await sumber.query<T[]>(sql, param);
    return hasil;
  }
  async function satu<T extends RowDataPacket>(sql: string, param?: ParamSql): Promise<T | null> {
    const hasil = await baris<T>(sql, param);
    return hasil[0] ?? null;
  }
  async function jalankan(sql: string, param?: ParamSql): Promise<ResultSetHeader> {
    const [hasil] = await sumber.query<ResultSetHeader>(sql, param);
    return hasil;
  }
  return { baris, satu, jalankan };
}

/** Pelaksana di atas pool (otomatis commit per statement). */
export const db: Pelaksana = {
  baris: (sql, param) => buatPelaksana(getPool()).baris(sql, param),
  satu: (sql, param) => buatPelaksana(getPool()).satu(sql, param),
  jalankan: (sql, param) => buatPelaksana(getPool()).jalankan(sql, param),
};

/**
 * Menjalankan beberapa query dalam satu transaksi.
 * Commit bila fungsi selesai, rollback bila melempar error.
 */
export async function denganTransaksi<T>(fungsi: (tx: Pelaksana) => Promise<T>): Promise<T> {
  const koneksi = await getPool().getConnection();
  try {
    await koneksi.beginTransaction();
    const hasil = await fungsi(buatPelaksana(koneksi));
    await koneksi.commit();
    return hasil;
  } catch (error) {
    try {
      await koneksi.rollback();
    } catch (errorRollback) {
      logger.error("Rollback transaksi gagal", { error: errorRollback });
    }
    throw error;
  } finally {
    koneksi.release();
  }
}

export interface StatusDb {
  terhubung: boolean;
  jumlahTabel: number | null;
}

/** Cek koneksi ke MySQL dan jumlah tabel di database aktif. */
export async function cekKoneksiDb(): Promise<StatusDb> {
  try {
    await db.satu("SELECT 1 AS ok");
    const hasil = await db.satu<RowDataPacket & { jumlah: number }>(
      "SELECT COUNT(*) AS jumlah FROM information_schema.tables WHERE table_schema = DATABASE()",
    );
    return { terhubung: true, jumlahTabel: Number(hasil?.jumlah ?? 0) };
  } catch (error) {
    logger.error("Cek koneksi database gagal", { error });
    return { terhubung: false, jumlahTabel: null };
  }
}

let cacheTidb: boolean | undefined;

/**
 * Klausa penguncian baris untuk satu tabel yang punya alias di query.
 * MySQL: `FOR UPDATE OF <alias>`. TiDB membaca nama setelah OF sebagai nama tabel asli,
 * jadi dipakai `FOR UPDATE OF <tabel>`. Deteksi sekali lewat VERSION() lalu di-cache.
 */
export async function klausaKunci(alias: string, tabel: string): Promise<string> {
  if (cacheTidb === undefined) {
    const v = await db.satu<RowDataPacket & { v: string }>("SELECT VERSION() AS v");
    cacheTidb = /tidb/i.test(v?.v ?? "");
  }
  return ` FOR UPDATE OF ${cacheTidb ? tabel : alias}`;
}
