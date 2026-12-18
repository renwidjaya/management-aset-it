// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { describe, expect, it } from "vitest";
import { adalahDuplikat, adalahMasihDirujuk, escapeLike, polaMengandung } from "@/lib/utils/sql";
import { bacaHalaman, bacaId, pilihDari } from "@/lib/utils/pagination";
import { skemaAset, type InputAset } from "@/lib/validations/aset";
import { cuplikan, hitungPerubahan, normalisasiInput } from "@/server/services/aset.diff";

const dasar = {
  kodeAset: "LPT-001",
  namaAset: "Laptop Kasir",
  idKategori: "2",
  kondisi: "layak",
};

describe("escapeLike", () => {
  it("menetralkan wildcard", () => {
    expect(escapeLike("50%_a\\b")).toBe("50\\%\\_a\\\\b");
    expect(polaMengandung("a%")).toBe("%a\\%%");
  });
});

describe("kode error MySQL", () => {
  it("mengenali duplikat dan rujukan", () => {
    expect(adalahDuplikat({ errno: 1062 })).toBe(true);
    expect(adalahMasihDirujuk({ errno: 1451 })).toBe(true);
    expect(adalahDuplikat(new Error("x"))).toBe(false);
    expect(adalahDuplikat(null)).toBe(false);
  });
});

describe("bacaHalaman / bacaId / pilihDari", () => {
  it("memberi default untuk nilai aneh dan membatasi maksimum", () => {
    expect(bacaHalaman({})).toEqual({ halaman: 1, perHalaman: 10, offset: 0 });
    expect(bacaHalaman({ halaman: "-3", perHalaman: "abc" })).toMatchObject({ halaman: 1, perHalaman: 10 });
    expect(bacaHalaman({ halaman: "3", perHalaman: "5000" })).toEqual({ halaman: 3, perHalaman: 100, offset: 200 });
  });
  it("bacaId hanya menerima bilangan bulat positif", () => {
    expect(bacaId("12")).toBe(12);
    for (const v of ["0", "-1", "1.5", "1e3", "abc", "", undefined, "99999999999"]) expect(bacaId(v)).toBeNull();
  });
  it("pilihDari memakai daftar putih", () => {
    expect(pilihDari("layak", ["layak", "tidak_layak"] as const)).toBe("layak");
    expect(pilihDari("'; DROP", ["layak"] as const)).toBeUndefined();
  });
});

describe("skemaAset", () => {
  it("menerima input minimum dan mengubah string kosong jadi null", () => {
    const h = skemaAset.parse({ ...dasar, merek: "  ", nilaiBeli: "", masaAset: "" });
    expect(h.idKategori).toBe(2);
    expect(h.merek).toBeNull();
    expect(h.nilaiBeli).toBeNull();
    expect(h.statusAset).toBe("tersedia");
  });
  it("Tidak Layak wajib keterangan", () => {
    const r = skemaAset.safeParse({ ...dasar, kondisi: "tidak_layak" });
    expect(r.success).toBe(false);
    expect(skemaAset.safeParse({ ...dasar, kondisi: "tidak_layak", keteranganKondisi: "Layar pecah" }).success).toBe(true);
  });
  it("menolak kode berkarakter berbahaya, nilai negatif, tanggal masa depan, status dipinjam", () => {
    expect(skemaAset.safeParse({ ...dasar, kodeAset: "a b;" }).success).toBe(false);
    expect(skemaAset.safeParse({ ...dasar, nilaiBeli: "-1" }).success).toBe(false);
    expect(skemaAset.safeParse({ ...dasar, tanggalPembelian: "2999-01-01" }).success).toBe(false);
    expect(skemaAset.safeParse({ ...dasar, statusAset: "dipinjam" }).success).toBe(false);
  });
});

describe("aset.diff", () => {
  const a = skemaAset.parse({ ...dasar, kondisi: "tidak_layak", keteranganKondisi: "Rusak" }) as InputAset;

  it("normalisasi menghapus keterangan saat Layak", () => {
    expect(normalisasiInput({ ...a, kondisi: "layak" }).keteranganKondisi).toBeNull();
    expect(normalisasiInput(a).keteranganKondisi).toBe("Rusak");
  });
  it("hitungPerubahan: null jika sama, hanya bidang berubah jika beda", () => {
    expect(hitungPerubahan(a, { ...a })).toBeNull();
    const p = hitungPerubahan(a, { ...a, namaAset: "Laptop Baru", nilaiBeli: 5 });
    expect(p?.dataLama).toEqual({ namaAset: "Laptop Kasir", nilaiBeli: null });
    expect(p?.dataBaru).toEqual({ namaAset: "Laptop Baru", nilaiBeli: 5 });
  });
  it("cuplikan memuat semua bidang riwayat", () => {
    expect(cuplikan(a)).toMatchObject({ kodeAset: "LPT-001", kondisi: "tidak_layak" });
  });
});
