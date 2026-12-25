// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/**
 * Runner migrasi dan seed SQL.
 *   yarn db:migrate   
 *   yarn db:seed      
 *   yarn db:seed-contoh 
 *   yarn db:status   
 *
 * Membaca DATABASE_URL dari .env. Migrasi yang sudah dijalankan dicatat di tabel
 * `schema_migrasi` beserta checksum; file yang diubah setelah dijalankan akan ditolak.
 */
import { config } from "dotenv";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import mysql, { type Connection, type RowDataPacket } from "mysql2/promise";
import { ambilKonfigDb } from "../src/lib/config/env";

config({ path: process.env.ENV_FILE ?? ".env", quiet: true });

const RAIZ = path.resolve(__dirname, "..");

async function daftarFile(folder: string): Promise<string[]> {
  const semua = await readdir(path.join(RAIZ, "db", folder));
  return semua.filter((f) => /^\d{3}_.+\.sql$/.test(f)).sort();
}

async function buka(): Promise<Connection> {
  const k = ambilKonfigDb();
  return mysql.createConnection({
    host: k.host,
    port: k.port,
    user: k.user,
    password: k.password,
    database: k.database,
    ssl: k.ssl,
    multipleStatements: true,
    charset: "utf8mb4",
  });
}

async function pastikanTabelMigrasi(koneksi: Connection): Promise<void> {
  await koneksi.query(`
    CREATE TABLE IF NOT EXISTS schema_migrasi (
      nama_file   VARCHAR(150) NOT NULL,
      checksum    CHAR(64)     NOT NULL,
      dijalankan  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (nama_file)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

const sha = (teks: string) => createHash("sha256").update(teks).digest("hex");

async function catatan(koneksi: Connection): Promise<Map<string, string>> {
  const [baris] = await koneksi.query<(RowDataPacket & { nama_file: string; checksum: string })[]>(
    "SELECT nama_file, checksum FROM schema_migrasi",
  );
  return new Map(baris.map((b) => [b.nama_file, b.checksum]));
}

async function adalahTidb(koneksi: Connection): Promise<boolean> {
  const [baris] = await koneksi.query<(RowDataPacket & { v: string })[]>("SELECT VERSION() AS v");
  return /tidb/i.test(baris[0]?.v ?? "");
}

/**
 * Menghapus perintah DROP/CREATE TRIGGER. CREATE TRIGGER bisa satu perintah (berakhir di titik koma
 * pertama) atau bersyarat `IF ... THEN ... END IF;` yang berisi titik koma di dalamnya.
 */
function hapusTrigger(sql: string): { sql: string; jumlah: number } {
  let jumlah = 0;
  const hitung = () => {
    jumlah++;
    return "";
  };
  const hasil = sql
    .replace(/DROP\s+TRIGGER[^;]*;/gi, "")
    .replace(/CREATE\s+TRIGGER[^;]*?\bTHEN\b[\s\S]*?END\s+IF\s*;/gi, hitung)
    .replace(/CREATE\s+TRIGGER[\s\S]*?;/gi, hitung);
  return { sql: hasil, jumlah };
}

async function migrasi(): Promise<void> {
  const koneksi = await buka();
  try {
    await pastikanTabelMigrasi(koneksi);
    const sudah = await catatan(koneksi);
    let dijalankan = 0;
    for (const file of await daftarFile("migrations")) {
      const sql = await readFile(path.join(RAIZ, "db", "migrations", file), "utf8");
      const checksum = sha(sql);
      const lama = sudah.get(file);
      if (lama) {
        if (lama !== checksum) throw new Error(`Migrasi ${file} sudah dijalankan tetapi isinya berubah. Buat migrasi baru, jangan ubah yang lama.`);
        console.log(`= ${file} (sudah dijalankan)`);
        continue;
      }
      console.log(`> menjalankan ${file}`);
      let isi = sql;
      if (await adalahTidb(koneksi)) {
        // TiDB tidak mendukung TRIGGER. Checksum tetap dihitung dari file asli agar sama dengan database MySQL.
        const tanpa = hapusTrigger(sql);
        if (tanpa.jumlah > 0) {
          console.warn(`! TiDB terdeteksi: ${tanpa.jumlah} perintah CREATE TRIGGER dilewati (append-only hanya dijaga kode aplikasi).`);
        }
        isi = tanpa.sql;
      }
      await koneksi.query(isi); // DDL MySQL tidak bisa di-rollback; file harus dijalankan utuh
      await koneksi.query("INSERT INTO schema_migrasi (nama_file, checksum) VALUES (?, ?)", [file, checksum]);
      dijalankan++;
    }
    console.log(dijalankan === 0 ? "Tidak ada migrasi baru." : `Selesai: ${dijalankan} migrasi dijalankan.`);
  } finally {
    await koneksi.end();
  }
}

async function seed(): Promise<void> {
  const koneksi = await buka();
  try {
    for (const file of await daftarFile("seeds")) {
      const sql = await readFile(path.join(RAIZ, "db", "seeds", file), "utf8");
      console.log(`> seed ${file}`);
      await koneksi.query(sql);
    }
    console.log("Seed selesai.");
  } finally {
    await koneksi.end();
  }
}

async function seedContoh(): Promise<void> {
  if (process.env.NODE_ENV === "production") throw new Error("Data contoh tidak boleh dimuat di produksi.");
  const koneksi = await buka();
  try {
    for (const file of await daftarFile("contoh")) {
      const sql = await readFile(path.join(RAIZ, "db", "contoh", file), "utf8");
      console.log(`> data contoh ${file}`);
      await koneksi.query(sql);
    }
    console.log("Data contoh selesai.");
  } finally {
    await koneksi.end();
  }
}

async function status(): Promise<void> {
  const koneksi = await buka();
  try {
    await pastikanTabelMigrasi(koneksi);
    const sudah = await catatan(koneksi);
    for (const file of await daftarFile("migrations")) {
      console.log(`${sudah.has(file) ? "[x]" : "[ ]"} ${file}`);
    }
  } finally {
    await koneksi.end();
  }
}

const perintah = process.argv[2];
const aksi = { migrate: migrasi, seed, "seed-contoh": seedContoh, status }[perintah as "migrate" | "seed" | "seed-contoh" | "status"];

if (!aksi) {
  console.error("Gunakan: tsx scripts/db.ts <migrate|seed|seed-contoh|status>");
  process.exit(1);
}

aksi().catch((error: unknown) => {
  console.error("Gagal:", error instanceof Error ? error.message : error);
  process.exit(1);
});
