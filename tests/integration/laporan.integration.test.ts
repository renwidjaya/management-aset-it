// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/**
 * Tes integrasi dashboard dan laporan terhadap MySQL NYATA.
 * Hanya jalan bila TEST_DATABASE_URL diisi (database uji khusus).
 */
import type { RowDataPacket } from "mysql2";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { JENIS_LAPORAN } from "@/features/laporan/types";
import type { PenggunaSesi } from "@/types";

const URL_UJI = process.env.TEST_DATABASE_URL;
vi.mock("server-only", () => ({}));

describe.skipIf(!URL_UJI)("dashboard dan laporan terhadap MySQL nyata", () => {
  let db: typeof import("@/lib/db").db;
  let tutup: () => Promise<void>;
  let aset: typeof import("@/server/services/aset.service");
  let kategori: typeof import("@/server/services/kategori.service");
  let pinjam: typeof import("@/server/services/peminjaman.service");
  let setuju: typeof import("@/server/services/persetujuan.service");
  let rawat: typeof import("@/server/services/pemeliharaan.service");
  let tugas: typeof import("@/server/services/penugasan.service");
  let lap: typeof import("@/server/services/laporan.service");
  let dash: typeof import("@/server/services/dashboard.service");
  let skemaAset: typeof import("@/lib/validations/aset").skemaAset;
  let admin: PenggunaSesi;
  let kepala: PenggunaSesi;
  let katA: number;
  let katB: number;
  let katKosong: number;
  let asetA1: number; // katA, layak, dipinjam (disetujui, terlambat)
  let asetB1: number; // katB, layak, tersedia
  const awalan = `l${Date.now().toString(36)}`;

  async function akun(nama: string, role: "admin" | "kepala_cabang"): Promise<PenggunaSesi> {
    const username = `${awalan}_${nama}`;
    const r = await db.jalankan("INSERT INTO pengguna (nama_pengguna, username, password, role, aktif) VALUES (?, ?, 'x', ?, 1)", [nama, username, role]);
    return { id: r.insertId, nama, username, peran: role };
  }
  const buat = (kode: string, kat: number, tambahan: Record<string, unknown> = {}) =>
    aset.buatAset(skemaAset.parse({ kodeAset: `${awalan}-${kode}`, namaAset: `Aset ${kode}`, idKategori: kat, kondisi: "layak", ...tambahan }), admin);
  const hitung = async (sql: string, param: (string | number)[] = []) => Number((await db.satu<RowDataPacket>(sql, param))!.n);

  beforeAll(async () => {
    process.env.DATABASE_URL = URL_UJI;
    const m = await import("@/lib/db");
    db = m.db;
    tutup = () => m.getPool().end();
    aset = await import("@/server/services/aset.service");
    kategori = await import("@/server/services/kategori.service");
    pinjam = await import("@/server/services/peminjaman.service");
    setuju = await import("@/server/services/persetujuan.service");
    rawat = await import("@/server/services/pemeliharaan.service");
    tugas = await import("@/server/services/penugasan.service");
    lap = await import("@/server/services/laporan.service");
    dash = await import("@/server/services/dashboard.service");
    skemaAset = (await import("@/lib/validations/aset")).skemaAset;
    admin = await akun("adm", "admin");
    kepala = await akun("kpl", "kepala_cabang");

    katA = await kategori.buatKategori({ kode: `A${awalan}`.toUpperCase(), nama: `Kat A ${awalan}`, keterangan: null }, admin);
    katB = await kategori.buatKategori({ kode: `B${awalan}`.toUpperCase(), nama: `Kat B ${awalan}`, keterangan: null }, admin);
    katKosong = await kategori.buatKategori({ kode: `Z${awalan}`.toUpperCase(), nama: `Kat Kosong ${awalan}`, keterangan: null }, admin);

    asetA1 = await buat("A1", katA, { nilaiBeli: "1000000", merek: "Dell", lokasi: `Ruang ${awalan}`, penanggungJawab: "Andi" });
    await buat("A2", katA, { nilaiBeli: "500000", kondisi: "tidak_layak", keteranganKondisi: "Layar pecah" });
    asetB1 = await buat("B1", katB, { nilaiBeli: "2500000" });

    // peminjaman disetujui yang sudah lewat tanggal kembali (terlambat)
    const { skemaPeminjamanBaru } = await import("@/lib/validations/peminjaman");
    const p = await pinjam.buatPeminjaman(
      skemaPeminjamanBaru.parse({ idAset: asetA1, namaPeminjam: "Budi", tujuan: "Rapat", tanggalPinjam: "2026-01-10", tanggalRencanaKembali: "2026-01-15" }),
      admin,
    );
    await pinjam.kirimPeminjaman(p, admin);
    const { skemaKeputusan } = await import("@/lib/validations/persetujuan");
    await setuju.putuskanPeminjaman(p, skemaKeputusan.parse({ keputusan: "APPROVED", komentar: "Silakan" }), kepala);

    // pemeliharaan selesai berbiaya, penugasan
    const { skemaLaporPemeliharaan, skemaSelesaiPemeliharaan } = await import("@/lib/validations/pemeliharaan");
    const r = await rawat.laporPemeliharaan(skemaLaporPemeliharaan.parse({ idAset: asetB1, tanggalLaporan: "2026-03-05", deskripsi: "Mati total" }), admin);
    await rawat.selesaikanPemeliharaan(r, skemaSelesaiPemeliharaan.parse({ tanggalSelesai: "2026-03-06", biaya: "300000", kondisiSetelah: "layak" }), admin);
    await tugas.tugaskanAset(asetB1, { penanggungJawab: "Sari", catatan: "Mutasi" }, admin);
  });

  afterAll(async () => {
    await tutup?.();
  });

  describe("dashboard", () => {
    it("angka cocok dengan isi tabel", async () => {
      const d = await dash.ambilDashboard();
      const r = d.ringkasan;
      expect(r.totalAset).toBe(await hitung("SELECT COUNT(*) n FROM aset_it WHERE deleted_at IS NULL"));
      expect(r.totalKategori).toBe(await hitung("SELECT COUNT(*) n FROM kategori_aset"));
      expect(r.layak).toBe(await hitung("SELECT COUNT(*) n FROM aset_it WHERE deleted_at IS NULL AND kondisi='layak'"));
      expect(r.tidakLayak).toBe(await hitung("SELECT COUNT(*) n FROM aset_it WHERE deleted_at IS NULL AND kondisi='tidak_layak'"));
      expect(r.layak + r.tidakLayak).toBe(r.totalAset);
      expect(r.tersedia + r.dipinjam + r.pemeliharaan + r.nonaktif).toBe(r.totalAset);
      expect(r.dipinjam).toBe(await hitung("SELECT COUNT(*) n FROM aset_it WHERE deleted_at IS NULL AND status_aset='dipinjam'"));
      expect(r.menunggu).toBe(await hitung("SELECT COUNT(*) n FROM peminjaman_aset WHERE status='PENDING'"));
      expect(r.terlambat).toBeGreaterThanOrEqual(1);
      expect(await dash.jumlahMenunggu()).toBe(r.menunggu);
    });

    it("distribusi per kategori memuat kategori tanpa aset dan jumlahnya sama dengan total", async () => {
      const d = await dash.ambilDashboard();
      expect(d.perKategori.find((k) => k.id === katKosong)?.jumlah).toBe(0);
      expect(d.perKategori.find((k) => k.id === katA)?.jumlah).toBe(2);
      expect(d.perKategori.reduce((s, k) => s + k.jumlah, 0)).toBe(d.ringkasan.totalAset);
    });

    it("aset yang dihapus tidak ikut terhitung; aktivitas terbaru terurut turun", async () => {
      const sebelum = (await dash.ambilDashboard()).ringkasan.totalAset;
      const id = await buat("DEL", katA);
      expect((await dash.ambilDashboard()).ringkasan.totalAset).toBe(sebelum + 1);
      await aset.hapusAset(id, admin);
      const d = await dash.ambilDashboard();
      expect(d.ringkasan.totalAset).toBe(sebelum);
      const ids = d.aktivitas.map((a) => a.id);
      expect(ids).toEqual([...ids].sort((x, y) => y - x));
      expect(d.aktivitas.length).toBeLessThanOrEqual(8);
    });
  });

  describe("laporan", () => {
    it.each(JENIS_LAPORAN)("laporan %s dapat dibangun tanpa filter, kolom dan baris selaras", async (jenis) => {
      const l = await lap.bangunLaporan(jenis, {});
      expect(l.kolom.length).toBeGreaterThan(0);
      for (const b of l.baris) expect(b).toHaveLength(l.kolom.length);
      expect(l.filterInfo).toBe("Semua data");
      expect(l.ringkasan.length).toBeGreaterThan(0);
    });

    it("inventaris: filter kategori, kondisi, status, dan kata kunci", async () => {
      const semuaA = await lap.bangunLaporan("inventaris", { idKategori: katA });
      expect(semuaA.baris.map((b) => b[1]).sort()).toEqual([`${awalan}-A1`, `${awalan}-A2`]);
      expect(semuaA.filterInfo).toContain("Kategori: Kat A");
      const tl = await lap.bangunLaporan("inventaris", { idKategori: katA, kondisi: "tidak_layak" });
      expect(tl.baris.map((b) => b[1])).toEqual([`${awalan}-A2`]);
      const dipinjam = await lap.bangunLaporan("inventaris", { idKategori: katA, status: "dipinjam" });
      expect(dipinjam.baris.map((b) => b[1])).toEqual([`${awalan}-A1`]);
      const cari = await lap.bangunLaporan("inventaris", { q: "Dell", idKategori: katA });
      expect(cari.baris).toHaveLength(1);
      expect(cari.baris[0]![9]).toMatch(/1\.000\.000/); // nilai beli berformat rupiah
      expect(semuaA.ringkasan.find((r) => r.label === "Total aset")?.nilai).toBe("2");
    });

    it("kata kunci dengan wildcard dan upaya injeksi tidak mengembalikan data lain", async () => {
      expect((await lap.bangunLaporan("inventaris", { q: "%" })).baris).toHaveLength(0);
      expect((await lap.bangunLaporan("inventaris", { q: "' OR 1=1 --" })).baris).toHaveLength(0);
      expect((await lap.bangunLaporan("peminjaman", { q: "x'; DROP TABLE aset_it;--" })).baris).toHaveLength(0);
      expect(await hitung("SELECT COUNT(*) n FROM aset_it")).toBeGreaterThan(0);
    });

    it("kategori: menyertakan kategori tanpa aset dengan nol; total dan nilai benar", async () => {
      const l = await lap.bangunLaporan("kategori", { q: awalan.toUpperCase() });
      const baris = (nama: string) => l.baris.find((b) => b[2].includes(nama))!;
      expect(baris("Kat A").slice(3, 8)).toEqual(["2", "1", "1", "1", expect.stringMatching(/1\.500\.000/)]);
      expect(baris("Kat Kosong").slice(3, 7)).toEqual(["0", "0", "0", "0"]);
    });

    it("kondisi: aset tidak layak tampil lebih dahulu dengan keterangannya", async () => {
      const l = await lap.bangunLaporan("kondisi", { idKategori: katA });
      expect(l.baris[0]![4]).toBe("Tidak Layak");
      expect(l.baris[0]![5]).toBe("Layar pecah");
      expect(l.baris[1]![4]).toBe("Layak");
    });

    it("lokasi: mengelompokkan per lokasi dan memakai 'Tanpa lokasi' bila kosong", async () => {
      const l = await lap.bangunLaporan("lokasi", { idKategori: katA });
      const peta = Object.fromEntries(l.baris.map((b) => [b[1], b[2]]));
      expect(peta[`Ruang ${awalan}`]).toBe("1");
      expect(peta["Tanpa lokasi"]).toBe("1");
    });

    it("peminjaman: filter status, tanggal (inklusif), dan penanda terlambat", async () => {
      const l = await lap.bangunLaporan("peminjaman", { idKategori: katA, status: "APPROVED" });
      expect(l.baris).toHaveLength(1);
      expect(l.baris[0]![7]).toBe("Disetujui (Terlambat)");
      expect((await lap.bangunLaporan("peminjaman", { idKategori: katA, dari: "2026-01-10", sampai: "2026-01-10" })).baris).toHaveLength(1);
      expect((await lap.bangunLaporan("peminjaman", { idKategori: katA, dari: "2026-01-11" })).baris).toHaveLength(0);
      expect((await lap.bangunLaporan("peminjaman", { idKategori: katA, sampai: "2026-01-09" })).baris).toHaveLength(0);
      expect(l.ringkasan.find((r) => r.label === "Terlambat")?.nilai).toBe("1");
    });

    it("persetujuan: memuat keputusan, komentar, dan pemutus", async () => {
      const l = await lap.bangunLaporan("persetujuan", { idKategori: katA });
      expect(l.baris).toHaveLength(1);
      expect(l.baris[0]!.slice(4)).toEqual(["Disetujui", "Silakan", "kpl"]);
      expect((await lap.bangunLaporan("persetujuan", { idKategori: katA, status: "REJECTED" })).baris).toHaveLength(0);
    });

    it("pemeliharaan: biaya dijumlah dan filter tanggal laporan bekerja", async () => {
      const l = await lap.bangunLaporan("pemeliharaan", { idKategori: katB, dari: "2026-03-01", sampai: "2026-03-31" });
      expect(l.baris).toHaveLength(1);
      expect(l.baris[0]![6]).toBe("Selesai");
      expect(l.ringkasan.find((r) => r.label === "Total biaya")?.nilai).toMatch(/300\.000/);
      expect((await lap.bangunLaporan("pemeliharaan", { idKategori: katB, dari: "2026-04-01" })).baris).toHaveLength(0);
    });

    it("penugasan: dari kosong menjadi '-' (bukan teks 'null') dan catatan terbaca", async () => {
      const l = await lap.bangunLaporan("penugasan", { idKategori: katB });
      expect(l.baris).toHaveLength(1);
      expect(l.baris[0]!.slice(3, 7)).toEqual(["-", "Sari", "Mutasi", "adm"]);
      // penugasan dari penanggung jawab lama ke baru
      await tugas.tugaskanAset(asetB1, { penanggungJawab: "Tono", catatan: null }, admin);
      const l2 = await lap.bangunLaporan("penugasan", { idKategori: katB });
      expect(l2.baris[0]!.slice(3, 6)).toEqual(["Sari", "Tono", "-"]); // terbaru di atas
    });

    it("catatCetak menulis laporan_aset (judul dan filter dipotong ke 150) dan audit", async () => {
      const sebelum = await hitung("SELECT COUNT(*) n FROM laporan_aset WHERE id_pengguna = ?", [admin.id]);
      const l = await lap.bangunLaporan("inventaris", { idKategori: katA });
      await lap.catatCetak(l, admin);
      await lap.catatCetak({ jenis: "inventaris", judul: "J".repeat(300), filterInfo: "F".repeat(300) }, admin);
      expect(await hitung("SELECT COUNT(*) n FROM laporan_aset WHERE id_pengguna = ?", [admin.id])).toBe(sebelum + 2);
      const t = await db.satu<RowDataPacket>("SELECT judul_laporan, filter_info FROM laporan_aset WHERE id_pengguna = ? ORDER BY id_laporan DESC LIMIT 1", [admin.id]);
      expect(t!.judul_laporan).toHaveLength(150);
      expect(t!.filter_info).toHaveLength(150);
      expect(await hitung("SELECT COUNT(*) n FROM log_audit WHERE aksi = 'laporan_dicetak' AND id_pengguna = ?", [admin.id])).toBe(2);
    });

    it("PDF dari laporan nyata valid", async () => {
      const { buatPdfLaporan } = await import("@/server/pdf/laporan-pdf");
      const l = await lap.bangunLaporan("inventaris", { idKategori: katA });
      const pdf = await buatPdfLaporan(l, { dicetakOleh: admin.nama, waktuCetak: "2026-12-19 08:00:00" });
      expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    });
  });
});
