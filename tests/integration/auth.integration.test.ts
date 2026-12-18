// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/**
 * Tes integrasi terhadap MySQL NYATA. Hanya berjalan bila TEST_DATABASE_URL diisi,
 * dan harus menunjuk database khusus uji yang sudah dimigrasi (yarn db:migrate).
 * JANGAN diarahkan ke database development/produksi: tes ini menulis dan menghapus data uji.
 *
 *   TEST_DATABASE_URL="mysql://root@127.0.0.1:3399/db_uji_aset" yarn test:integrasi
 */
import bcrypt from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const URL_UJI = process.env.TEST_DATABASE_URL;
vi.mock("server-only", () => ({}));

describe.skipIf(!URL_UJI)("autentikasi terhadap MySQL nyata", () => {
  let db: typeof import("@/lib/db").db;
  let layanan: typeof import("@/server/services/auth.service");
  let tutup: () => Promise<void>;
  const PASSWORD = "Rahasia12345";
  const awalan = `uji_${Date.now()}`;

  async function buatAkun(nama: string, ubah: { aktif?: number; role?: string; hapus?: boolean } = {}) {
    const hash = await bcrypt.hash(PASSWORD, 4);
    await db.jalankan(
      "INSERT INTO pengguna (nama_pengguna, username, password, role, aktif, deleted_at) VALUES (?, ?, ?, ?, ?, ?)",
      [nama, `${awalan}_${nama}`, hash, ubah.role ?? "admin", ubah.aktif ?? 1, ubah.hapus ? "2026-01-01 00:00:00" : null],
    );
    return `${awalan}_${nama}`;
  }

  beforeAll(async () => {
    process.env.DATABASE_URL = URL_UJI;
    const modDb = await import("@/lib/db");
    db = modDb.db;
    layanan = await import("@/server/services/auth.service");
    tutup = () => modDb.getPool().end();
  });

  afterAll(async () => {
    await tutup?.();
  });

  it("login berhasil, tercatat di log_audit, dan tidak mengembalikan hash", async () => {
    const username = await buatAkun("ani", { role: "kepala_cabang" });
    const sesi = await layanan.verifikasiKredensial({ username, password: PASSWORD, alamatIp: "10.9.9.1" });
    expect(sesi.peran).toBe("kepala_cabang");
    expect(JSON.stringify(sesi)).not.toContain("$2");
    const log = await db.baris("SELECT aksi, alamat_ip FROM log_audit WHERE id_entitas = ?", [layanan.kunciPercobaan(username)]);
    expect(log).toEqual([expect.objectContaining({ aksi: "login_berhasil", alamat_ip: "10.9.9.1" })]);
  });

  it("menolak akun nonaktif dan akun yang dihapus", async () => {
    const nonaktif = await buatAkun("nonaktif", { aktif: 0 });
    const dihapus = await buatAkun("dihapus", { hapus: true });
    await expect(layanan.verifikasiKredensial({ username: nonaktif, password: PASSWORD })).rejects.toBeInstanceOf(layanan.KredensialSalahError);
    await expect(layanan.verifikasiKredensial({ username: dihapus, password: PASSWORD })).rejects.toBeInstanceOf(layanan.KredensialSalahError);
  });

  it("mengunci setelah 5 gagal, lalu login benar pun ditolak sementara", async () => {
    const username = await buatAkun("kunci");
    for (let i = 0; i < layanan.BATAS_GAGAL_USERNAME; i++) {
      await expect(layanan.verifikasiKredensial({ username, password: "salah" })).rejects.toBeInstanceOf(layanan.KredensialSalahError);
    }
    await expect(layanan.verifikasiKredensial({ username, password: PASSWORD })).rejects.toBeInstanceOf(layanan.AkunTerkunciError);
  });

  it("login berhasil mereset hitungan gagal", async () => {
    const username = await buatAkun("reset");
    for (let i = 0; i < layanan.BATAS_GAGAL_USERNAME - 1; i++) {
      await layanan.verifikasiKredensial({ username, password: "salah" }).catch(() => undefined);
    }
    await expect(layanan.verifikasiKredensial({ username, password: PASSWORD })).resolves.toBeDefined();
    // setelah sukses, 4 kali gagal lagi masih belum mengunci
    for (let i = 0; i < layanan.BATAS_GAGAL_USERNAME - 1; i++) {
      await layanan.verifikasiKredensial({ username, password: "salah" }).catch(() => undefined);
    }
    await expect(layanan.verifikasiKredensial({ username, password: PASSWORD })).resolves.toBeDefined();
  });

  it("username berisi karakter SQL diperlakukan sebagai data biasa", async () => {
    await expect(
      layanan.verifikasiKredensial({ username: "' OR '1'='1' -- ", password: "apa saja" }),
    ).rejects.toBeInstanceOf(layanan.KredensialSalahError);
    const [{ jumlah }] = await db.baris<{ jumlah: number } & import("mysql2/promise").RowDataPacket>("SELECT COUNT(*) AS jumlah FROM pengguna");
    expect(jumlah).toBeGreaterThan(0);
  });

  it("log_audit bersifat append-only (trigger menolak UPDATE dan DELETE)", async () => {
    await expect(db.jalankan("UPDATE log_audit SET aksi = 'x' LIMIT 1")).rejects.toThrow(/append-only/);
    await expect(db.jalankan("DELETE FROM log_audit LIMIT 1")).rejects.toThrow(/append-only/);
  });

  it("DB menolak aset tidak layak tanpa keterangan (BR-01)", async () => {
    const [{ id_pengguna }] = await db.baris<{ id_pengguna: number } & import("mysql2/promise").RowDataPacket>(
      "SELECT id_pengguna FROM pengguna LIMIT 1",
    );
    const [{ id_kategori }] = await db.baris<{ id_kategori: number } & import("mysql2/promise").RowDataPacket>(
      "SELECT id_kategori FROM kategori_aset LIMIT 1",
    );
    await expect(
      db.jalankan(
        "INSERT INTO aset_it (id_kategori, id_pengguna, kode_aset, nama_aset, kondisi, tanggal_input) VALUES (?, ?, ?, 'X', 'tidak_layak', CURDATE())",
        [id_kategori, id_pengguna, `${awalan}-ASET`],
      ),
    ).rejects.toThrow(/ck_aset_ket_kondisi/);
  });
});
