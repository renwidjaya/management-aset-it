// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { describe, expect, it, vi } from "vitest";
import { bacaFilterLaporan, filterKeQuery } from "@/features/laporan/query";
import { JENIS_LAPORAN, META_LAPORAN, adalahJenisLaporan, type LaporanDto } from "@/features/laporan/types";

vi.mock("server-only", () => ({}));

describe("bacaFilterLaporan", () => {
  it("mengambil filter sah dan menukar tanggal yang terbalik", () => {
    const f = bacaFilterLaporan("peminjaman", { dari: "2026-12-31", sampai: "2026-12-01", kategori: "3", status: "APPROVED", q: " dell " });
    expect(f).toEqual({ q: "dell", dari: "2026-12-01", sampai: "2026-12-31", idKategori: 3, status: "APPROVED" });
  });
  it("mengabaikan nilai tidak sah (tanggal, status di luar daftar, kategori bukan angka)", () => {
    const f = bacaFilterLaporan("peminjaman", { dari: "2026-02-30", sampai: "besok", kategori: "1 OR 1=1", status: "'; DROP TABLE aset_it;--" });
    expect(f).toEqual({});
  });
  it("hanya menerapkan filter yang berlaku untuk jenis itu", () => {
    const f = bacaFilterLaporan("kategori", { dari: "2026-01-01", kategori: "2", status: "tersedia", kondisi: "layak", q: "lap" });
    expect(f).toEqual({ q: "lap" });
    expect(bacaFilterLaporan("pemeliharaan", { kondisi: "layak", status: "selesai" })).toEqual({ status: "selesai" });
    expect(bacaFilterLaporan("inventaris", { status: "APPROVED" })).toEqual({});
  });
  it("memotong kata kunci terlalu panjang", () => {
    expect(bacaFilterLaporan("inventaris", { q: "x".repeat(500) }).q).toHaveLength(100);
  });
  it("filterKeQuery menghasilkan query string yang dapat dibaca ulang (round trip)", () => {
    const f = bacaFilterLaporan("inventaris", { q: "a&b=c", dari: "2026-01-01", kategori: "4", status: "dipinjam", kondisi: "tidak_layak" });
    const ulang = bacaFilterLaporan("inventaris", Object.fromEntries(new URLSearchParams(filterKeQuery(f))));
    expect(ulang).toEqual(f);
  });
});

describe("metadata laporan", () => {
  it("mencakup 8 jenis dan adalahJenisLaporan menolak selain itu", () => {
    expect(JENIS_LAPORAN).toHaveLength(8);
    for (const j of JENIS_LAPORAN) expect(META_LAPORAN[j].judul).toMatch(/^Laporan /);
    expect(adalahJenisLaporan("inventaris")).toBe(true);
    for (const x of ["", undefined, "../etc/passwd", "INVENTARIS", "pengguna"]) expect(adalahJenisLaporan(x)).toBe(false);
  });
});

describe("buatPdfLaporan", () => {
  const dasar = (baris: string[][], lebar = 4): LaporanDto => ({
    jenis: "kategori",
    judul: "Laporan Uji",
    filterInfo: "Semua data",
    kolom: Array.from({ length: lebar }, (_, i) => ({ judul: `Kolom ${i + 1}`, bobot: 1, rata: i === 0 ? ("kanan" as const) : ("kiri" as const) })),
    baris,
    ringkasan: [{ label: "Total", nilai: String(baris.length) }],
    terpotong: false,
  });
  const jumlahHalaman = (pdf: Buffer) => (pdf.toString("latin1").match(/\/Type \/Page\b(?!s)/g) ?? []).length;

  it("menghasilkan PDF valid, termasuk saat data kosong", async () => {
    const { buatPdfLaporan } = await import("@/server/pdf/laporan-pdf");
    const pdf = await buatPdfLaporan(dasar([]), { dicetakOleh: "Admin", waktuCetak: "2026-12-19 08:00:00" });
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.subarray(-6).toString()).toContain("%%EOF");
    expect(jumlahHalaman(pdf)).toBe(1);
  });

  it("memecah data panjang ke banyak halaman dan menangani teks panjang / karakter khusus", async () => {
    const { buatPdfLaporan } = await import("@/server/pdf/laporan-pdf");
    const baris = Array.from({ length: 200 }, (_, i) => [String(i + 1), `Aset ${i} (é ü ñ) & <b>`, "x ".repeat(80), "Rp 1.000.000"]);
    const pdf = await buatPdfLaporan(dasar(baris), { dicetakOleh: "Admin", waktuCetak: "2026-12-19 08:00:00" });
    expect(jumlahHalaman(pdf)).toBeGreaterThan(3);
  });

  it("kolom banyak memakai lanskap", async () => {
    const { buatPdfLaporan } = await import("@/server/pdf/laporan-pdf");
    const pdf = await buatPdfLaporan(dasar([["1", "a", "b", "c", "d", "e", "f", "g"]], 8), { dicetakOleh: "Admin", waktuCetak: "2026-12-19 08:00:00" });
    expect(pdf.toString("latin1")).toMatch(/\/MediaBox \[0 0 841\.89/);
  });
});
