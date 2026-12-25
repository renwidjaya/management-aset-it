// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { describe, expect, it } from "vitest";
import { bolehkah, IZIN, type Izin } from "@/server/permissions/matriks";

const semua = Object.keys(IZIN) as Izin[];

describe("matriks izin (sesuai docs/requirements.md)", () => {
  it("tanpa peran tidak punya izin apa pun", () => {
    for (const izin of semua) {
      expect(bolehkah(null, izin)).toBe(false);
      expect(bolehkah(undefined, izin)).toBe(false);
    }
  });

  it("Admin tidak boleh memutuskan persetujuan (BR-03)", () => {
    expect(bolehkah("admin", "persetujuan.putuskan")).toBe(false);
    expect(bolehkah("kepala_cabang", "persetujuan.putuskan")).toBe(true);
  });

  it("hanya Kepala Cabang yang boleh menghapus riwayat keputusan dari daftar", () => {
    expect(bolehkah("kepala_cabang", "persetujuan.hapusRiwayat")).toBe(true);
    expect(bolehkah("admin", "persetujuan.hapusRiwayat")).toBe(false);
  });

  it("Kepala Cabang tidak boleh mengelola data master atau transaksi", () => {
    for (const izin of [
      "pengguna.kelola",
      "kategori.kelola",
      "lokasi.kelola",
      "aset.kelola",
      "penugasan.kelola",
      "peminjaman.kelola",
      "pemeliharaan.kelola",
    ] as const) {
      expect(bolehkah("kepala_cabang", izin), izin).toBe(false);
      expect(bolehkah("admin", izin), izin).toBe(true);
    }
  });

  it("keduanya boleh melihat aset, laporan, dan berkomentar", () => {
    for (const izin of ["aset.lihat", "laporan.lihat", "laporan.cetak", "komentar.tulis", "dashboard.lihat", "riwayat.lihat"] as const) {
      expect(bolehkah("admin", izin), izin).toBe(true);
      expect(bolehkah("kepala_cabang", izin), izin).toBe(true);
    }
  });
});
