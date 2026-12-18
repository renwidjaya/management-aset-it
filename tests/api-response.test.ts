// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { gagal, sukses } from "@/lib/utils/api-response";
import { DilarangError, KonflikError } from "@/lib/utils/errors";

describe("respons API seragam", () => {
  it("sukses membungkus data dan meta", async () => {
    const res = sukses([1], { halaman: 1, perHalaman: 10, total: 1 });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ sukses: true, data: [1], meta: { halaman: 1, perHalaman: 10, total: 1 } });
  });

  it("memetakan AppError ke status dan kode yang benar", async () => {
    const res = gagal(new DilarangError());
    expect(res.status).toBe(403);
    expect((await res.json()).error.kode).toBe("DILARANG");
    expect(gagal(new KonflikError()).status).toBe(409);
  });

  it("memetakan ZodError ke 422 dengan detail bidang", async () => {
    const hasil = z.object({ nama: z.string().min(3) }).safeParse({ nama: "a" });
    if (hasil.success) throw new Error("harus gagal");
    const res = gagal(hasil.error);
    expect(res.status).toBe(422);
    expect((await res.json()).error.detail[0].bidang).toBe("nama");
  });

  it("error tak dikenal menjadi 500 generik tanpa membocorkan pesan asli", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = gagal(new Error("password db = rahasia"));
    const badan = JSON.stringify(await res.json());
    expect(res.status).toBe(500);
    expect(badan).not.toContain("rahasia");
    spy.mockRestore();
  });
});
