// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { describe, expect, it } from "vitest";
import { terlambat } from "@/features/peminjaman/types";
import { hariIni } from "@/lib/utils/format";
import { skemaLaporPemeliharaan, skemaSelesaiPemeliharaan } from "@/lib/validations/pemeliharaan";
import { skemaPeminjamanBaru, skemaPengembalian } from "@/lib/validations/peminjaman";
import { skemaPenugasan } from "@/lib/validations/penugasan";
import { tanggalWajib } from "@/lib/validations/umum";

const pinjam = { idAset: "3", namaPeminjam: "Budi", tujuan: "Rapat", tanggalPinjam: "2026-12-01", tanggalRencanaKembali: "2026-12-05" };

describe("tanggalWajib", () => {
  it("menolak kosong dan format salah, menerima tanggal sah", () => {
    expect(tanggalWajib("T").safeParse("").success).toBe(false);
    expect(tanggalWajib("T").safeParse(undefined).success).toBe(false);
    expect(tanggalWajib("T").safeParse("2026-02-30").success).toBe(false);
    expect(tanggalWajib("T").parse("2026-12-19")).toBe("2026-12-19");
  });
});

describe("skemaPeminjamanBaru (BR-10)", () => {
  it("menerima input sah dan mengubah id menjadi angka", () => {
    expect(skemaPeminjamanBaru.parse(pinjam).idAset).toBe(3);
  });
  it("menolak rencana kembali sebelum tanggal pinjam; sama hari boleh", () => {
    expect(skemaPeminjamanBaru.safeParse({ ...pinjam, tanggalRencanaKembali: "2026-11-30" }).success).toBe(false);
    expect(skemaPeminjamanBaru.safeParse({ ...pinjam, tanggalRencanaKembali: "2026-12-01" }).success).toBe(true);
  });
  it("menolak field wajib kosong", () => {
    for (const k of ["idAset", "namaPeminjam", "tujuan", "tanggalPinjam", "tanggalRencanaKembali"]) {
      expect(skemaPeminjamanBaru.safeParse({ ...pinjam, [k]: "" }).success).toBe(false);
    }
  });
});

describe("skemaPengembalian", () => {
  const dasar = { tanggalKembali: "2026-12-05", kondisiKembali: "layak" };
  it("Tidak Layak wajib keterangan", () => {
    expect(skemaPengembalian.safeParse({ ...dasar, kondisiKembali: "tidak_layak" }).success).toBe(false);
    expect(skemaPengembalian.safeParse({ ...dasar, kondisiKembali: "tidak_layak", keteranganKembali: "Layar retak" }).success).toBe(true);
  });
  it("menolak tanggal masa depan dan kondisi tidak dikenal", () => {
    expect(skemaPengembalian.safeParse({ ...dasar, tanggalKembali: "2999-01-01" }).success).toBe(false);
    expect(skemaPengembalian.safeParse({ ...dasar, kondisiKembali: "rusak" }).success).toBe(false);
  });
});

describe("pemeliharaan & penugasan", () => {
  it("lapor: deskripsi wajib dan tanggal tidak di masa depan", () => {
    const dasar = { idAset: "1", tanggalLaporan: "2026-12-01", deskripsi: "Mati total" };
    expect(skemaLaporPemeliharaan.safeParse(dasar).success).toBe(true);
    expect(skemaLaporPemeliharaan.safeParse({ ...dasar, deskripsi: " " }).success).toBe(false);
    expect(skemaLaporPemeliharaan.safeParse({ ...dasar, tanggalLaporan: "2999-01-01" }).success).toBe(false);
  });
  it("selesai: biaya tidak negatif, tidak layak wajib keterangan", () => {
    const dasar = { tanggalSelesai: "2026-12-02", kondisiSetelah: "layak", biaya: "150000" };
    expect(skemaSelesaiPemeliharaan.parse(dasar).biaya).toBe(150000);
    expect(skemaSelesaiPemeliharaan.safeParse({ ...dasar, biaya: "-5" }).success).toBe(false);
    expect(skemaSelesaiPemeliharaan.safeParse({ ...dasar, kondisiSetelah: "tidak_layak" }).success).toBe(false);
  });
  it("penugasan: penanggung jawab wajib, catatan opsional", () => {
    expect(skemaPenugasan.parse({ penanggungJawab: " Sari " })).toEqual({ penanggungJawab: "Sari", catatan: null });
    expect(skemaPenugasan.safeParse({ penanggungJawab: "" }).success).toBe(false);
  });
});

describe("terlambat", () => {
  const dasar = { status: "APPROVED" as const, tanggalKembali: null, tanggalRencanaKembali: "2026-12-01" };
  it("hanya untuk disetujui, belum kembali, lewat rencana", () => {
    expect(terlambat(dasar, "2026-12-02")).toBe(true);
    expect(terlambat(dasar, "2026-12-01")).toBe(false);
    expect(terlambat({ ...dasar, tanggalKembali: "2026-12-01" }, "2026-12-09")).toBe(false);
    expect(terlambat({ ...dasar, status: "PENDING" }, "2026-12-09")).toBe(false);
  });
  it("hariIni berformat YYYY-MM-DD", () => {
    expect(hariIni()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
