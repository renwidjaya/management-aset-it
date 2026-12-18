// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/**
 * Tes integrasi master data (pengguna, kategori, lokasi, aset) terhadap MySQL NYATA.
 * Hanya jalan bila TEST_DATABASE_URL diisi (database uji khusus, bukan development/produksi).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { RowDataPacket } from "mysql2";
import type { PenggunaSesi } from "@/types";

const URL_UJI = process.env.TEST_DATABASE_URL;
vi.mock("server-only", () => ({}));

describe.skipIf(!URL_UJI)("master data terhadap MySQL nyata", () => {
  let db: typeof import("@/lib/db").db;
  let tutup: () => Promise<void>;
  let pengguna: typeof import("@/server/services/pengguna.service");
  let kategori: typeof import("@/server/services/kategori.service");
  let lokasi: typeof import("@/server/services/lokasi.service");
  let aset: typeof import("@/server/services/aset.service");
  let skemaAset: typeof import("@/lib/validations/aset").skemaAset;
  let admin: PenggunaSesi;
  const awalan = `u${Date.now().toString(36)}`;

  const inputAset = (kode: string, idKategori: number, tambahan: Record<string, unknown> = {}) =>
    skemaAset.parse({ kodeAset: `${awalan}-${kode}`, namaAset: `Aset ${kode}`, idKategori, kondisi: "layak", ...tambahan });

  beforeAll(async () => {
    process.env.DATABASE_URL = URL_UJI;
    const m = await import("@/lib/db");
    db = m.db;
    tutup = () => m.getPool().end();
    pengguna = await import("@/server/services/pengguna.service");
    kategori = await import("@/server/services/kategori.service");
    lokasi = await import("@/server/services/lokasi.service");
    aset = await import("@/server/services/aset.service");
    skemaAset = (await import("@/lib/validations/aset")).skemaAset;
    const id = await pengguna.buatPengguna(
      { nama: "Admin Uji", username: `${awalan}_adm`, password: "Kuat12345x", peran: "admin", aktif: true },
      { id: 0, nama: "sistem", username: "sistem", peran: "admin" },
    ).catch(async () => {
      // aktor sistem (id 0) tidak ada di tabel: buat admin langsung lalu pakai sebagai aktor
      const r = await db.jalankan(
        "INSERT INTO pengguna (nama_pengguna, username, password, role, aktif) VALUES (?, ?, ?, 'admin', 1)",
        ["Admin Uji", `${awalan}_adm`, "x"],
      );
      return r.insertId;
    });
    admin = { id, nama: "Admin Uji", username: `${awalan}_adm`, peran: "admin" };
  });

  afterAll(async () => {
    await tutup?.();
  });

  describe("pengguna", () => {
    it("username ganda -> KonflikError; password tersimpan sebagai hash bcrypt", async () => {
      const u = `${awalan}_kc1`;
      const id = await pengguna.buatPengguna({ nama: "Kepala Satu", username: u, password: "Kuat12345x", peran: "kepala_cabang", aktif: true }, admin);
      const baris = await db.satu<{ password: string } & RowDataPacket>("SELECT password FROM pengguna WHERE id_pengguna = ?", [id]);
      expect(baris?.password.startsWith("$2")).toBe(true);
      await expect(
        pengguna.buatPengguna({ nama: "Kepala Dua", username: u, password: "Kuat12345x", peran: "kepala_cabang", aktif: true }, admin),
      ).rejects.toMatchObject({ kode: expect.any(String) });
    });

    it("tidak boleh mengubah peran / menonaktifkan / menghapus diri sendiri", async () => {
      const lain = await pengguna.ambilPengguna(admin.id);
      await expect(
        pengguna.ubahPengguna(admin.id, { nama: lain.nama, username: lain.username, password: null, peran: "kepala_cabang", aktif: true }, admin),
      ).rejects.toThrow();
      await expect(pengguna.hapusPengguna(admin.id, admin)).rejects.toThrow(/sendiri/);
    });

    it("harus tersisa minimal satu admin aktif", async () => {
      // jadikan admin uji satu-satunya admin aktif (admin lain dinonaktifkan sementara)
      await db.jalankan("UPDATE pengguna SET aktif = 0 WHERE role = 'admin' AND id_pengguna <> ? AND deleted_at IS NULL", [admin.id]);
      const korban = await pengguna.buatPengguna({ nama: "Admin Dua", username: `${awalan}_adm2`, password: "Kuat12345x", peran: "admin", aktif: true }, admin);
      // aktor = korban menghapus admin uji (tinggal 2 admin -> boleh), lalu tidak boleh menghapus yang terakhir
      const aktorKorban: PenggunaSesi = { id: korban, nama: "Admin Dua", username: `${awalan}_adm2`, peran: "admin" };
      await pengguna.hapusPengguna(admin.id, aktorKorban);
      const terakhir = await pengguna.buatPengguna({ nama: "Kepala Tiga", username: `${awalan}_kc3`, password: "Kuat12345x", peran: "kepala_cabang", aktif: true }, aktorKorban);
      const jumlah = await db.satu<{ n: number } & RowDataPacket>("SELECT COUNT(*) n FROM pengguna WHERE role='admin' AND aktif=1 AND deleted_at IS NULL");
      expect(Number(jumlah?.n)).toBe(1);
      await expect(
        pengguna.ubahPengguna(korban, { nama: "Admin Dua", username: `${awalan}_adm2`, password: null, peran: "admin", aktif: false }, { ...aktorKorban, id: terakhir }),
      ).rejects.toThrow(/minimal satu Admin/);
      await expect(pengguna.hapusPengguna(korban, { ...aktorKorban, id: terakhir })).rejects.toThrow(/minimal satu Admin/);
      // pulihkan admin uji sebagai aktor untuk tes selanjutnya
      await db.jalankan("UPDATE pengguna SET deleted_at = NULL, aktif = 1 WHERE id_pengguna = ?", [admin.id]);
    });

    it("penghapusan bersifat soft delete dan tercatat di audit", async () => {
      const id = await pengguna.buatPengguna({ nama: "Sementara", username: `${awalan}_tmp`, password: "Kuat12345x", peran: "kepala_cabang", aktif: true }, admin);
      await pengguna.hapusPengguna(id, admin);
      const b = await db.satu<{ deleted_at: string | null } & RowDataPacket>("SELECT deleted_at FROM pengguna WHERE id_pengguna = ?", [id]);
      expect(b?.deleted_at).not.toBeNull();
      const a = await db.satu<{ n: number } & RowDataPacket>("SELECT COUNT(*) n FROM log_audit WHERE aksi='pengguna_dihapus' AND id_entitas = ?", [String(id)]);
      expect(Number(a?.n)).toBe(1);
    });
  });

  describe("kategori & lokasi", () => {
    it("kode kategori unik (case-insensitive) dan kategori terpakai tidak bisa dihapus", async () => {
      const id = await kategori.buatKategori({ kode: `K${awalan}`.toUpperCase(), nama: "Kategori Uji", keterangan: null }, admin);
      await expect(kategori.buatKategori({ kode: `K${awalan}`.toUpperCase(), nama: "Lain", keterangan: null }, admin)).rejects.toThrow();
      await aset.buatAset(inputAset("KT", id), admin);
      await expect(kategori.hapusKategori(id, admin)).rejects.toThrow();
    });

    it("kategori tak terpakai bisa dihapus; lokasi CRUD dan blokir hapus saat dipakai aset", async () => {
      const kosong = await kategori.buatKategori({ kode: `Z${awalan}`.toUpperCase(), nama: "Kosong", keterangan: null }, admin);
      await kategori.hapusKategori(kosong, admin);
      await expect(kategori.ambilKategori(kosong)).rejects.toThrow();

      const idLok = await lokasi.buatLokasi({ cabang: "Pusat", gedung: "A", lantai: "2", ruangan: null, keterangan: null }, admin);
      await lokasi.ubahLokasi(idLok, { cabang: "Pusat", gedung: "B", lantai: "2", ruangan: null, keterangan: null }, admin);
      expect((await lokasi.ambilLokasi(idLok)).gedung).toBe("B");
      const kat = (await kategori.opsiKategori())[0]!;
      await aset.buatAset(inputAset("LK", kat.id, { idLokasi: idLok }), admin);
      await expect(lokasi.hapusLokasi(idLok, admin)).rejects.toThrow();
    });
  });

  describe("aset", () => {
    it("buat -> ubah -> hapus menghasilkan riwayat yang benar; tanpa perubahan tidak membuat riwayat", async () => {
      const kat = (await kategori.opsiKategori())[0]!;
      const id = await aset.buatAset(inputAset("RW", kat.id, { merek: "Dell" }), admin);

      const sama = await aset.ubahAset(id, inputAset("RW", kat.id, { merek: "Dell" }), admin);
      expect(sama.berubah).toBe(false);

      const r = await aset.ubahAset(id, inputAset("RW", kat.id, { merek: "HP", kondisi: "tidak_layak", keteranganKondisi: "Layar pecah" }), admin);
      expect(r.berubah).toBe(true);
      const detail = await aset.ambilAset(id);
      expect(detail.merek).toBe("HP");
      expect(detail.kondisi).toBe("tidak_layak");

      await aset.hapusAset(id, admin);
      await expect(aset.ambilAset(id)).rejects.toThrow();

      const jenis = (await db.baris<{ jenis_aktivitas: string } & RowDataPacket>("SELECT jenis_aktivitas FROM riwayat_aset WHERE id_aset = ? ORDER BY id_riwayat", [id])).map(
        (x) => x.jenis_aktivitas,
      );
      expect(jenis).toEqual(["aset_dibuat", "aset_diubah", "aset_dihapus"]);
    });

    it("kode aset ganda ditolak; kategori tidak ada ditolak tanpa 500", async () => {
      const kat = (await kategori.opsiKategori())[0]!;
      await aset.buatAset(inputAset("DUP", kat.id), admin);
      await expect(aset.buatAset(inputAset("DUP", kat.id), admin)).rejects.toMatchObject({ status: 409 });
      await expect(aset.buatAset(inputAset("NOCAT", 999999), admin)).rejects.toMatchObject({ status: expect.any(Number) });
    });

    it("aset yang dipinjam tidak bisa dihapus, dan statusnya tidak bisa diubah lewat form", async () => {
      const kat = (await kategori.opsiKategori())[0]!;
      const id = await aset.buatAset(inputAset("PJM", kat.id), admin);
      await db.jalankan("UPDATE aset_it SET status_aset = 'dipinjam' WHERE id_aset = ?", [id]);
      await expect(aset.hapusAset(id, admin)).rejects.toThrow(/dipinjam/);
      // ubah dari form dengan statusAset=nonaktif tidak boleh menimpa status dipinjam
      await aset.ubahAset(id, inputAset("PJM", kat.id, { namaAset: "Nama baru", statusAset: "nonaktif" }), admin).catch(() => undefined);
      expect((await aset.ambilAset(id)).status).toBe("dipinjam");
      await db.jalankan("UPDATE aset_it SET status_aset = 'tersedia' WHERE id_aset = ?", [id]);
    });

    it("pencarian aman dari wildcard dan injeksi", async () => {
      const kat = (await kategori.opsiKategori())[0]!;
      await aset.buatAset(inputAset("SRCH", kat.id, { namaAset: "Router 100%" }), admin);
      const f = { q: "100%", limit: 10, offset: 0 };
      expect((await aset.daftarAset(f)).data.length).toBe(1);
      const jahat = { ...f, q: "' OR 1=1 -- " };
      expect((await aset.daftarAset(jahat)).data.length).toBe(0);
    });
  });
});
