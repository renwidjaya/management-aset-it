// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/**
 * Tes integrasi ganti kata sandi sendiri terhadap MySQL NYATA.
 * Hanya jalan bila TEST_DATABASE_URL diisi (database uji khusus).
 */
import bcrypt from "bcryptjs";
import type { RowDataPacket } from "mysql2";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PenggunaSesi } from "@/types";

const URL_UJI = process.env.TEST_DATABASE_URL;
vi.mock("server-only", () => ({}));

describe.skipIf(!URL_UJI)("ganti kata sandi terhadap MySQL nyata", () => {
  let db: typeof import("@/lib/db").db;
  let tutup: () => Promise<void>;
  let profil: typeof import("@/server/services/profil.service");
  let auth: typeof import("@/server/services/auth.service");
  let skema: typeof import("@/lib/validations/profil").skemaGantiPassword;
  const awalan = `g${Date.now().toString(36)}`;
  const LAMA = "KataLama12345";

  async function akun(nama: string): Promise<PenggunaSesi> {
    const username = `${awalan}_${nama}`;
    const r = await db.jalankan("INSERT INTO pengguna (nama_pengguna, username, password, role, aktif) VALUES (?, ?, ?, 'admin', 1)", [
      nama,
      username,
      await bcrypt.hash(LAMA, 4),
    ]);
    return { id: r.insertId, nama, username, peran: "admin" };
  }
  const form = (lama: string, baru = "KataBaru98765", konfirmasi = baru) => skema.parse({ passwordLama: lama, passwordBaru: baru, konfirmasi });
  const hash = async (id: number) => (await db.satu<RowDataPacket>("SELECT password FROM pengguna WHERE id_pengguna = ?", [id]))!.password as string;

  beforeAll(async () => {
    process.env.DATABASE_URL = URL_UJI;
    const m = await import("@/lib/db");
    db = m.db;
    tutup = () => m.getPool().end();
    profil = await import("@/server/services/profil.service");
    auth = await import("@/server/services/auth.service");
    skema = (await import("@/lib/validations/profil")).skemaGantiPassword;
  });

  afterAll(async () => {
    await tutup?.();
  });

  it("berhasil: hash berganti, login lama gagal, login baru berhasil, tercatat di audit", async () => {
    const u = await akun("a");
    const sebelum = await hash(u.id);
    await profil.gantiPasswordSendiri(u, form(LAMA));
    const sesudah = await hash(u.id);
    expect(sesudah).not.toBe(sebelum);
    expect(sesudah.startsWith("$2")).toBe(true);
    await expect(auth.verifikasiKredensial({ username: u.username, password: LAMA, alamatIp: "10.7.7.1" })).rejects.toThrow();
    const sesi = await auth.verifikasiKredensial({ username: u.username, password: "KataBaru98765", alamatIp: "10.7.7.1" });
    expect(sesi.id).toBe(u.id);
    const a = await db.satu<RowDataPacket>("SELECT COUNT(*) n FROM log_audit WHERE aksi = 'password_diganti' AND id_pengguna = ?", [u.id]);
    expect(Number(a!.n)).toBe(1);
  });

  it("kata sandi lama salah ditolak, hash tidak berubah, kegagalan tercatat", async () => {
    const u = await akun("b");
    const sebelum = await hash(u.id);
    await expect(profil.gantiPasswordSendiri(u, form("SalahSalah123"))).rejects.toThrow(/saat ini salah/);
    expect(await hash(u.id)).toBe(sebelum);
    const a = await db.satu<RowDataPacket>("SELECT COUNT(*) n FROM log_audit WHERE aksi = 'ganti_password_gagal' AND id_pengguna = ?", [u.id]);
    expect(Number(a!.n)).toBe(1);
  });

  it("setelah 5 percobaan gagal, percobaan berikutnya dikunci walau kata sandi benar", async () => {
    const u = await akun("c");
    for (let i = 0; i < 5; i++) await expect(profil.gantiPasswordSendiri(u, form("SalahSalah123"))).rejects.toThrow(/saat ini salah/);
    await expect(profil.gantiPasswordSendiri(u, form(LAMA))).rejects.toThrow(/Terlalu banyak percobaan/);
    expect(await bcrypt.compare(LAMA, await hash(u.id))).toBe(true); // tidak berubah
  });

  it("akun nonaktif atau terhapus tidak dapat mengganti kata sandi", async () => {
    const u = await akun("d");
    await db.jalankan("UPDATE pengguna SET aktif = 0 WHERE id_pengguna = ?", [u.id]);
    await expect(profil.gantiPasswordSendiri(u, form(LAMA))).rejects.toThrow(/tidak ditemukan/);
  });
});

describe("skemaGantiPassword", () => {
  it("menolak konfirmasi berbeda, kata sandi sama dengan lama, dan kata sandi lemah", async () => {
    const { skemaGantiPassword: s } = await import("@/lib/validations/profil");
    expect(s.safeParse({ passwordLama: "KataLama12345", passwordBaru: "KataBaru98765", konfirmasi: "KataBaru98766" }).success).toBe(false);
    expect(s.safeParse({ passwordLama: "KataLama12345", passwordBaru: "KataLama12345", konfirmasi: "KataLama12345" }).success).toBe(false);
    expect(s.safeParse({ passwordLama: "KataLama12345", passwordBaru: "pendek1", konfirmasi: "pendek1" }).success).toBe(false);
    expect(s.safeParse({ passwordLama: "KataLama12345", passwordBaru: "KataBaru98765", konfirmasi: "KataBaru98765" }).success).toBe(true);
  });
});
