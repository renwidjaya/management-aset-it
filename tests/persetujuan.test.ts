// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { describe, expect, it } from "vitest";
import { skemaKeputusan, skemaKomentar } from "@/lib/validations/persetujuan";
import { bolehkah } from "@/server/permissions/matriks";

describe("skemaKeputusan (BR-09)", () => {
  it("setuju boleh tanpa komentar", () => {
    expect(skemaKeputusan.parse({ keputusan: "APPROVED" }).komentar).toBeNull();
  });
  it("tolak dan minta revisi wajib komentar (spasi saja ditolak)", () => {
    for (const keputusan of ["REJECTED", "REVISION_REQUESTED"]) {
      expect(skemaKeputusan.safeParse({ keputusan }).success).toBe(false);
      expect(skemaKeputusan.safeParse({ keputusan, komentar: "   " }).success).toBe(false);
      expect(skemaKeputusan.safeParse({ keputusan, komentar: "Tanggal belum jelas" }).success).toBe(true);
    }
  });
  it("menolak keputusan di luar daftar (mis. PENDING / CANCELLED)", () => {
    for (const keputusan of ["PENDING", "CANCELLED", "DRAFT", "", undefined]) {
      expect(skemaKeputusan.safeParse({ keputusan, komentar: "x" }).success).toBe(false);
    }
  });
});

describe("skemaKomentar", () => {
  it("wajib terisi dan dibatasi 2000 karakter", () => {
    expect(skemaKomentar.safeParse({ isi: "  " }).success).toBe(false);
    expect(skemaKomentar.safeParse({ isi: "a".repeat(2001) }).success).toBe(false);
    expect(skemaKomentar.parse({ isi: " Halo " }).isi).toBe("Halo");
  });
});

describe("izin persetujuan (BR-03)", () => {
  it("hanya Kepala Cabang yang dapat memutuskan; keduanya dapat berkomentar", () => {
    expect(bolehkah("kepala_cabang", "persetujuan.putuskan")).toBe(true);
    expect(bolehkah("admin", "persetujuan.putuskan")).toBe(false);
    expect(bolehkah("admin", "persetujuan.lihat")).toBe(false);
    expect(bolehkah("admin", "komentar.tulis")).toBe(true);
    expect(bolehkah("kepala_cabang", "komentar.tulis")).toBe(true);
  });
});
