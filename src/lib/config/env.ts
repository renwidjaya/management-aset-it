// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { z } from "zod";

/**
 * Validasi variabel lingkungan. Modul ini sengaja tanpa dependensi framework
 * agar bisa dipakai juga oleh skrip (migrasi/seed) dan tes.
 * Pesan error hanya menyebut NAMA variabel, tidak pernah nilainya.
 */
const skemaEnv = z.object({
  DATABASE_URL: z
    .string()
    .min(1, "wajib diisi")
    .refine((nilai) => nilai.startsWith("mysql://"), "harus berformat mysql://pengguna:kata_sandi@host:3306/nama_database"),
  DB_TIMEZONE: z
    .string()
    .regex(/^[+-]\d{2}:\d{2}$/, "harus berformat +07:00")
    .default("+07:00"),
  DB_POOL_LIMIT: z.coerce.number().int().min(1).max(50).default(10),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type Env = z.infer<typeof skemaEnv>;

export interface KonfigDb {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  timezone: string;
  batasKoneksi: number;
  /** Opsi TLS untuk database di cloud (mis. TiDB Cloud). Tidak diisi = tanpa TLS. */
  ssl?: { rejectUnauthorized: boolean; minVersion?: string };
}

let cacheEnv: Env | undefined;

export function ambilEnv(): Env {
  if (cacheEnv) return cacheEnv;
  const hasil = skemaEnv.safeParse(process.env);
  if (!hasil.success) {
    const daftar = hasil.error.issues
      .map((isu) => `${isu.path.join(".") || "env"}: ${isu.message}`)
      .join("; ");
    throw new Error(`Konfigurasi lingkungan tidak valid (${daftar}). Periksa file .env, contoh di .env.example.`);
  }
  cacheEnv = hasil.data;
  return cacheEnv;
}

/**
 * Membaca opsi TLS dari parameter `?ssl=` pada DATABASE_URL:
 * `?ssl=true` (TLS 1.2+ dengan verifikasi sertifikat) atau JSON `?ssl={"rejectUnauthorized":true}`.
 */
function bacaSsl(url: URL): KonfigDb["ssl"] {
  const mentah = url.searchParams.get("ssl");
  if (mentah === null || mentah === "" || mentah === "false") return undefined;
  const dasar = { rejectUnauthorized: true, minVersion: "TLSv1.2" };
  if (mentah === "true") return dasar;
  try {
    const nilai = JSON.parse(mentah) as { rejectUnauthorized?: unknown };
    return { ...dasar, rejectUnauthorized: nilai.rejectUnauthorized !== false };
  } catch {
    throw new Error("Konfigurasi lingkungan tidak valid (DATABASE_URL: parameter ssl harus true atau JSON).");
  }
}

export function ambilKonfigDb(): KonfigDb {
  const env = ambilEnv();
  const url = new URL(env.DATABASE_URL);
  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!database) {
    throw new Error("Konfigurasi lingkungan tidak valid (DATABASE_URL: nama database kosong).");
  }
  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
    timezone: env.DB_TIMEZONE,
    batasKoneksi: env.DB_POOL_LIMIT,
    ssl: bacaSsl(url),
  };
}

/** Hanya untuk tes: mengosongkan cache agar env baru terbaca. */
export function resetCacheEnv(): void {
  cacheEnv = undefined;
}
