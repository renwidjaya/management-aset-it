// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { describe, expect, it } from "vitest";
import { amankanTujuan, skemaLogin } from "@/lib/validations/auth";
import { skemaPasswordBaru, skemaUsername } from "@/lib/validations/pengguna";

describe("validasi login", () => {
  it("menolak field kosong", () => {
    expect(skemaLogin.safeParse({ username: "", password: "x" }).success).toBe(false);
    expect(skemaLogin.safeParse({ username: "a", password: "" }).success).toBe(false);
  });
  it("memangkas spasi di username", () => {
    const h = skemaLogin.parse({ username: "  admin  ", password: "x" });
    expect(h.username).toBe("admin");
  });
});

describe("kebijakan password baru", () => {
  it.each([
    ["pendek1", false],
    ["hanyahurufsemua", false],
    ["1234567890123", false],
    ["Kuat12345x", true],
    ["a".repeat(70) + "1" + "é", false], // > 72 byte
  ])("%s -> %s", (nilai, sah) => {
    expect(skemaPasswordBaru.safeParse(nilai).success).toBe(sah);
  });
});

describe("username", () => {
  it("hanya karakter aman", () => {
    expect(skemaUsername.safeParse("kepala.cabang").success).toBe(true);
    expect(skemaUsername.safeParse("a b").success).toBe(false);
    expect(skemaUsername.safeParse("x'; DROP TABLE pengguna;--").success).toBe(false);
  });
});

describe("amankanTujuan (open redirect)", () => {
  it("menerima path internal", () => {
    expect(amankanTujuan("/aset?halaman=2")).toBe("/aset?halaman=2");
  });
  it.each(["https://jahat.example", "//jahat.example", "/\\jahat.example", "javascript:alert(1)", "/login", "/api/v1/auth/me", "", null, undefined])(
    "menolak %s",
    (nilai) => {
      expect(amankanTujuan(nilai as string | null | undefined)).toBe("/dashboard");
    },
  );
});
