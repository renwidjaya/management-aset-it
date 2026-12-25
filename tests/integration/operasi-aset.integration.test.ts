// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/**
 * Tes integrasi alur peminjaman, pemeliharaan, dan penugasan terhadap MySQL NYATA.
 * Hanya jalan bila TEST_DATABASE_URL diisi (database uji khusus).
 */
import type { RowDataPacket } from "mysql2";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PenggunaSesi } from "@/types";

const URL_UJI = process.env.TEST_DATABASE_URL;
vi.mock("server-only", () => ({}));

describe.skipIf(!URL_UJI)("operasi aset terhadap MySQL nyata", () => {
  let db: typeof import("@/lib/db").db;
  let tutup: () => Promise<void>;
  let aset: typeof import("@/server/services/aset.service");
  let pinjam: typeof import("@/server/services/peminjaman.service");
  let rawat: typeof import("@/server/services/pemeliharaan.service");
  let tugas: typeof import("@/server/services/penugasan.service");
  let skemaAset: typeof import("@/lib/validations/aset").skemaAset;
  let admin: PenggunaSesi;
  let idKategori: number;
  const awalan = `o${Date.now().toString(36)}`;
  let urut = 0;

  const buatAset = async (tambahan: Record<string, unknown> = {}) =>
    aset.buatAset(skemaAset.parse({ kodeAset: `${awalan}-${++urut}`, namaAset: "Aset Uji", idKategori, kondisi: "layak", ...tambahan }), admin);
  const statusAset = async (id: number) => (await aset.ambilAset(id)).status;
  const jenisRiwayat = async (id: number) =>
    (await db.baris<RowDataPacket & { j: string }>("SELECT jenis_aktivitas AS j FROM riwayat_aset WHERE id_aset = ? ORDER BY id_riwayat", [id])).map((r) => r.j);
  const formPinjam = (idAset: number, tambahan: Record<string, unknown> = {}) => ({
    idAset,
    namaPeminjam: "Budi",
    tujuan: "Rapat",
    tanggalPinjam: "2026-12-01",
    tanggalRencanaKembali: "2026-12-05",
    ...tambahan,
  });

  beforeAll(async () => {
    process.env.DATABASE_URL = URL_UJI;
    const m = await import("@/lib/db");
    db = m.db;
    tutup = () => m.getPool().end();
    aset = await import("@/server/services/aset.service");
    pinjam = await import("@/server/services/peminjaman.service");
    rawat = await import("@/server/services/pemeliharaan.service");
    tugas = await import("@/server/services/penugasan.service");
    skemaAset = (await import("@/lib/validations/aset")).skemaAset;
    const r = await db.jalankan("INSERT INTO pengguna (nama_pengguna, username, password, role, aktif) VALUES (?, ?, 'x', 'admin', 1)", [
      "Admin Operasi",
      `${awalan}_adm`,
    ]);
    admin = { id: r.insertId, nama: "Admin Operasi", username: `${awalan}_adm`, peran: "admin" };
    idKategori = (await db.satu<RowDataPacket & { id: number }>("SELECT id_kategori AS id FROM kategori_aset LIMIT 1"))!.id;
  });

  afterAll(async () => {
    await tutup?.();
  });

  describe("peminjaman", () => {
    it("hanya aset tersedia dan layak yang dapat diajukan", async () => {
      const v = await import("@/lib/validations/peminjaman");
      const tidakLayak = await buatAset({ kondisi: "tidak_layak", keteranganKondisi: "Rusak" });
      const nonaktif = await buatAset({ statusAset: "nonaktif" });
      await expect(pinjam.buatPeminjaman(v.skemaPeminjamanBaru.parse(formPinjam(tidakLayak)), admin)).rejects.toThrow(/Tidak Layak/);
      await expect(pinjam.buatPeminjaman(v.skemaPeminjamanBaru.parse(formPinjam(nonaktif)), admin)).rejects.toThrow(/nonaktif/);
      await expect(pinjam.buatPeminjaman(v.skemaPeminjamanBaru.parse(formPinjam(999999)), admin)).rejects.toThrow(/tidak ditemukan/);
    });

    it("Draft -> ubah -> kirim (PENDING) -> tidak bisa diubah/dikirim lagi -> batalkan; satu pending per aset", async () => {
      const v = await import("@/lib/validations/peminjaman");
      const a = await buatAset();
      const p1 = await pinjam.buatPeminjaman(v.skemaPeminjamanBaru.parse(formPinjam(a)), admin);
      expect((await pinjam.ambilPeminjaman(p1)).status).toBe("DRAFT");
      await pinjam.ubahPeminjaman(p1, v.skemaPeminjamanUbah.parse({ ...formPinjam(a), namaPeminjam: "Sari" }), admin);
      expect((await pinjam.ambilPeminjaman(p1)).namaPeminjam).toBe("Sari");

      await pinjam.kirimPeminjaman(p1, admin);
      expect((await pinjam.ambilPeminjaman(p1)).status).toBe("PENDING");
      await expect(pinjam.kirimPeminjaman(p1, admin)).rejects.toThrow();
      await expect(pinjam.ubahPeminjaman(p1, v.skemaPeminjamanUbah.parse(formPinjam(a)), admin)).rejects.toThrow(/Draft/);

      const p2 = await pinjam.buatPeminjaman(v.skemaPeminjamanBaru.parse(formPinjam(a)), admin);
      await expect(pinjam.kirimPeminjaman(p2, admin)).rejects.toThrow(/menunggu persetujuan/);

      await pinjam.batalkanPeminjaman(p1, admin);
      expect((await pinjam.ambilPeminjaman(p1)).status).toBe("CANCELLED");
      await expect(pinjam.batalkanPeminjaman(p1, admin)).rejects.toThrow();
      // hapus dari daftar: hanya yang sudah selesai; hilang dari daftar, ambil tetap ada
      await pinjam.hapusPeminjaman(p1, admin);
      expect((await pinjam.daftarPeminjaman({ limit: 500, offset: 0 })).data.some((x) => x.id === p1)).toBe(false);
      await expect(pinjam.hapusPeminjaman(p1, admin)).rejects.toThrow();
      await pinjam.kirimPeminjaman(p2, admin); // sekarang boleh
      expect(await statusAset(a)).toBe("tersedia"); // status aset baru berubah saat APPROVED (Phase 8)
    });

    it("revisi dapat diubah dan dikirim ulang (BR-06)", async () => {
      const v = await import("@/lib/validations/peminjaman");
      const a = await buatAset();
      const p = await pinjam.buatPeminjaman(v.skemaPeminjamanBaru.parse(formPinjam(a)), admin);
      await db.jalankan("UPDATE peminjaman_aset SET status = 'REVISION_REQUESTED' WHERE id_peminjaman = ?", [p]);
      await pinjam.ubahPeminjaman(p, v.skemaPeminjamanUbah.parse(formPinjam(a, { tujuan: "Tujuan baru" })), admin);
      await pinjam.kirimPeminjaman(p, admin);
      expect((await pinjam.ambilPeminjaman(p)).status).toBe("PENDING");
    });

    it("pengembalian: hanya APPROVED, sekali saja; aset kembali tersedia + riwayat", async () => {
      const v = await import("@/lib/validations/peminjaman");
      const a = await buatAset();
      const p = await pinjam.buatPeminjaman(v.skemaPeminjamanBaru.parse(formPinjam(a)), admin);
      const kembali = v.skemaPengembalian.parse({ tanggalKembali: "2026-12-04", kondisiKembali: "layak" });
      await expect(pinjam.catatPengembalian(p, kembali, admin)).rejects.toThrow(/disetujui/);

      // simulasi keputusan Kepala Cabang (alur persetujuan dibuat di Phase 8)
      await db.jalankan("UPDATE peminjaman_aset SET status = 'APPROVED' WHERE id_peminjaman = ?", [p]);
      await db.jalankan("UPDATE aset_it SET status_aset = 'dipinjam' WHERE id_aset = ?", [a]);
      await expect(pinjam.catatPengembalian(p, v.skemaPengembalian.parse({ tanggalKembali: "2026-11-30", kondisiKembali: "layak" }), admin)).rejects.toThrow(/sebelum tanggal pinjam/);

      await pinjam.catatPengembalian(p, kembali, admin);
      expect(await statusAset(a)).toBe("tersedia");
      expect((await pinjam.ambilPeminjaman(p)).tanggalKembali).toBe("2026-12-04");
      expect(await jenisRiwayat(a)).toContain("peminjaman_dikembalikan");
      await expect(pinjam.catatPengembalian(p, kembali, admin)).rejects.toThrow(/sudah dicatat/);
    });

    it("kembali Tidak Layak memperbarui kondisi aset", async () => {
      const v = await import("@/lib/validations/peminjaman");
      const a = await buatAset();
      const p = await pinjam.buatPeminjaman(v.skemaPeminjamanBaru.parse(formPinjam(a)), admin);
      await db.jalankan("UPDATE peminjaman_aset SET status = 'APPROVED' WHERE id_peminjaman = ?", [p]);
      await db.jalankan("UPDATE aset_it SET status_aset = 'dipinjam' WHERE id_aset = ?", [a]);
      await pinjam.catatPengembalian(p, v.skemaPengembalian.parse({ tanggalKembali: "2026-12-04", kondisiKembali: "tidak_layak", keteranganKembali: "Layar retak" }), admin);
      const d = await aset.ambilAset(a);
      expect(d.kondisi).toBe("tidak_layak");
      expect(d.keteranganKondisi).toBe("Layar retak");
      expect(d.status).toBe("tersedia");
    });

    it("database menolak dua peminjaman aktif untuk satu aset (A5)", async () => {
      const a = await buatAset();
      const ins = () =>
        db.jalankan(
          "INSERT INTO peminjaman_aset (id_aset, id_pengguna, nama_peminjam, tujuan, tanggal_pinjam, tanggal_rencana_kembali, status) VALUES (?, ?, 'x', 'x', '2026-12-01', '2026-12-02', 'APPROVED')",
          [a, admin.id],
        );
      await ins();
      await expect(ins()).rejects.toMatchObject({ errno: 1062 });
    });
  });

  describe("pemeliharaan", () => {
    it("lapor -> proses -> selesai: status aset, kondisi, biaya, riwayat", async () => {
      const v = await import("@/lib/validations/pemeliharaan");
      const a = await buatAset();
      const id = await rawat.laporPemeliharaan(v.skemaLaporPemeliharaan.parse({ idAset: a, tanggalLaporan: "2026-12-01", deskripsi: "Mati total" }), admin);
      expect(await statusAset(a)).toBe("pemeliharaan");
      await expect(aset.hapusAset(a, admin)).rejects.toThrow(/pemeliharaan/);

      await rawat.prosesPemeliharaan(id, admin);
      await expect(rawat.prosesPemeliharaan(id, admin)).rejects.toThrow();
      await expect(rawat.selesaikanPemeliharaan(id, v.skemaSelesaiPemeliharaan.parse({ tanggalSelesai: "2026-11-30", kondisiSetelah: "layak" }), admin)).rejects.toThrow(/sebelum tanggal laporan/);

      await rawat.selesaikanPemeliharaan(id, v.skemaSelesaiPemeliharaan.parse({ tanggalSelesai: "2026-12-03", biaya: "250000", kondisiSetelah: "layak" }), admin);
      const p = await rawat.ambilPemeliharaan(id);
      expect(p.status).toBe("selesai");
      expect(Number(p.biaya)).toBe(250000);
      expect(await statusAset(a)).toBe("tersedia");
      await expect(rawat.batalkanPemeliharaan(id, admin)).rejects.toThrow(/sudah selesai/);
      expect((await jenisRiwayat(a)).filter((j) => j === "pemeliharaan")).toHaveLength(3);
    });

    it("batalkan mengembalikan aset tersedia; aset dipinjam/nonaktif tidak bisa dilaporkan", async () => {
      const v = await import("@/lib/validations/pemeliharaan");
      const a = await buatAset();
      const id = await rawat.laporPemeliharaan(v.skemaLaporPemeliharaan.parse({ idAset: a, tanggalLaporan: "2026-12-01", deskripsi: "Cek" }), admin);
      await rawat.batalkanPemeliharaan(id, admin);
      expect(await statusAset(a)).toBe("tersedia");
      expect((await rawat.ambilPemeliharaan(id)).status).toBe("dibatalkan");

      await db.jalankan("UPDATE aset_it SET status_aset = 'dipinjam' WHERE id_aset = ?", [a]);
      await expect(rawat.laporPemeliharaan(v.skemaLaporPemeliharaan.parse({ idAset: a, tanggalLaporan: "2026-12-01", deskripsi: "x" }), admin)).rejects.toThrow(/dipinjam/);
      const nonaktif = await buatAset({ statusAset: "nonaktif" });
      await expect(rawat.laporPemeliharaan(v.skemaLaporPemeliharaan.parse({ idAset: nonaktif, tanggalLaporan: "2026-12-01", deskripsi: "x" }), admin)).rejects.toThrow(/nonaktif/);
    });

    it("aset yang sudah dalam pemeliharaan atau sedang dipinjam tidak bisa dilaporkan; setelah selesai bisa dilaporkan lagi", async () => {
      const v = await import("@/lib/validations/pemeliharaan");
      const lapor = (idAset: number, deskripsi: string) => rawat.laporPemeliharaan(v.skemaLaporPemeliharaan.parse({ idAset, tanggalLaporan: "2026-12-01", deskripsi }), admin);
      const a = await buatAset();
      const id1 = await lapor(a, "Layar mati");
      await expect(lapor(a, "Keyboard rusak")).rejects.toThrow(/pemeliharaan/);
      await rawat.selesaikanPemeliharaan(id1, v.skemaSelesaiPemeliharaan.parse({ tanggalSelesai: "2026-12-02", kondisiSetelah: "layak" }), admin);
      expect(await statusAset(a)).toBe("tersedia");
      await lapor(a, "Rusak lagi");
      expect(await statusAset(a)).toBe("pemeliharaan");
    });

    it("selesai dengan kondisi Tidak Layak menyimpan keterangan", async () => {
      const v = await import("@/lib/validations/pemeliharaan");
      const a = await buatAset();
      const id = await rawat.laporPemeliharaan(v.skemaLaporPemeliharaan.parse({ idAset: a, tanggalLaporan: "2026-12-01", deskripsi: "Cek" }), admin);
      await rawat.selesaikanPemeliharaan(id, v.skemaSelesaiPemeliharaan.parse({ tanggalSelesai: "2026-12-02", kondisiSetelah: "tidak_layak", keteranganKondisi: "Tak bisa diperbaiki" }), admin);
      const d = await aset.ambilAset(a);
      expect([d.kondisi, d.keteranganKondisi, d.status]).toEqual(["tidak_layak", "Tak bisa diperbaiki", "tersedia"]);
    });
  });

  describe("penugasan", () => {
    it("mengganti penanggung jawab dan mencatat riwayat lama -> baru; tanpa perubahan ditolak", async () => {
      const a = await buatAset({ penanggungJawab: "Andi" });
      await tugas.tugaskanAset(a, { penanggungJawab: "Sari", catatan: "Mutasi" }, admin);
      expect((await aset.ambilAset(a)).penanggungJawab).toBe("Sari");
      const r = (await aset.daftarRiwayatAset(a)).find((x) => x.aktivitas === "penugasan")!;
      expect(r.dataLama).toEqual({ penanggungJawab: "Andi" });
      expect(r.dataBaru).toEqual({ penanggungJawab: "Sari", catatan: "Mutasi" });
      await expect(tugas.tugaskanAset(a, { penanggungJawab: "Sari", catatan: null }, admin)).rejects.toThrow(/tidak berubah/);
      await expect(tugas.tugaskanAset(999999, { penanggungJawab: "X", catatan: null }, admin)).rejects.toThrow(/tidak ditemukan/);
    });
  });
});
