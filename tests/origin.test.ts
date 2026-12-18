// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { describe, expect, it } from "vitest";
import { originDiizinkan } from "@/lib/utils/origin";

describe("originDiizinkan (CSRF REST)", () => {
  it("mengizinkan permintaan tanpa Origin dan Origin yang sama dengan Host", () => {
    expect(originDiizinkan(null, ["aset.example.com"])).toBe(true);
    expect(originDiizinkan("https://aset.example.com", ["aset.example.com"])).toBe(true);
    expect(originDiizinkan("http://localhost:3000", ["localhost:3000"])).toBe(true);
    expect(originDiizinkan("https://ASET.example.com", ["aset.EXAMPLE.com"])).toBe(true);
  });
  it("mengizinkan host dari x-forwarded-host (di belakang reverse proxy)", () => {
    expect(originDiizinkan("https://aset.example.com", ["127.0.0.1:3000", "aset.example.com"])).toBe(true);
  });
  it("menolak origin lain, port berbeda, dan Origin tidak valid", () => {
    expect(originDiizinkan("https://jahat.example", ["aset.example.com"])).toBe(false);
    expect(originDiizinkan("https://aset.example.com.jahat.example", ["aset.example.com"])).toBe(false);
    expect(originDiizinkan("http://localhost:4000", ["localhost:3000"])).toBe(false);
    expect(originDiizinkan("null", ["aset.example.com"])).toBe(false);
    expect(originDiizinkan("https://aset.example.com", [null, null])).toBe(false);
  });
});
