import { describe, expect, it } from "vitest";
import { dapatDihapus, masihDipinjam } from "@/features/peminjaman/types";

describe("dapatDihapus (peminjaman)", () => {
  it("hanya menolak yang menunggu persetujuan", () => {
    expect(dapatDihapus({ status: "PENDING" })).toBe(false);
    expect(dapatDihapus({ status: "APPROVED" })).toBe(true);
    expect(masihDipinjam({ status: "APPROVED", tanggalKembali: null })).toBe(true);
    expect(masihDipinjam({ status: "APPROVED", tanggalKembali: "2026-12-20" })).toBe(false);
  });
  it("mengizinkan yang sudah selesai", () => {
    expect(dapatDihapus({ status: "APPROVED" })).toBe(true);
    for (const status of ["DRAFT", "REJECTED", "REVISION_REQUESTED", "CANCELLED"] as const) {
      expect(dapatDihapus({ status })).toBe(true);
    }
  });
});
