// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { z } from "zod";

/**
 * Helper skema form. Semua helper menerima input mentah dari form (string) maupun
 * nilai yang sudah dibersihkan (number/null) sehingga skema yang sama aman dipakai
 * di klien (React Hook Form) dan diulang di server (idempoten).
 */

export const teksWajib = (label: string, maks: number) =>
  z
    .string({ error: `${label} wajib diisi.` })
    .trim()
    .min(1, `${label} wajib diisi.`)
    .max(maks, `${label} maksimal ${maks} karakter.`);

export const teksOpsional = (label: string, maks: number) =>
  z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => {
      const t = typeof v === "string" ? v.trim() : "";
      return t === "" ? null : t;
    })
    .pipe(z.string().max(maks, `${label} maksimal ${maks} karakter.`).nullable())
    .prefault(null);

const kosong = (v: unknown) => v === null || v === undefined || (typeof v === "string" && v.trim() === "");

export const idWajib = (label: string) =>
  z.union([z.string(), z.number()], { error: `${label} wajib dipilih.` }).transform((v, ctx) => {
    const n = Number(v);
    if (kosong(v) || !Number.isInteger(n) || n <= 0) {
      ctx.addIssue({ code: "custom", message: `${label} wajib dipilih.` });
      return z.NEVER;
    }
    return n;
  });

export const idOpsional = (label: string) =>
  z.union([z.string(), z.number(), z.null(), z.undefined()]).transform((v, ctx) => {
    if (kosong(v)) return null;
    const n = Number(v);
    if (!Number.isInteger(n) || n <= 0) {
      ctx.addIssue({ code: "custom", message: `${label} tidak valid.` });
      return z.NEVER;
    }
    return n;
  }).prefault(null);

interface OpsiAngka {
  min?: number;
  max?: number;
  bulat?: boolean;
}

export const angkaOpsional = (label: string, { min = 0, max = 9_999_999_999_999.99, bulat = false }: OpsiAngka = {}) =>
  z.union([z.string(), z.number(), z.null(), z.undefined()]).transform((v, ctx) => {
    if (kosong(v)) return null;
    const n = typeof v === "number" ? v : Number(String(v).trim());
    if (!Number.isFinite(n)) {
      ctx.addIssue({ code: "custom", message: `${label} harus berupa angka.` });
      return z.NEVER;
    }
    if (bulat && !Number.isInteger(n)) {
      ctx.addIssue({ code: "custom", message: `${label} harus bilangan bulat.` });
      return z.NEVER;
    }
    if (n < min || n > max) {
      ctx.addIssue({ code: "custom", message: `${label} harus antara ${min} dan ${max}.` });
      return z.NEVER;
    }
    return Math.round(n * 100) / 100;
  }).prefault(null);

export const tanggalOpsional = (label: string) =>
  z.union([z.string(), z.null(), z.undefined()]).transform((v, ctx) => {
    if (kosong(v)) return null;
    const t = String(v).trim();
    const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
    const tgl = cocok ? new Date(Date.UTC(Number(cocok[1]), Number(cocok[2]) - 1, Number(cocok[3]))) : null;
    const sah = !!cocok && !!tgl && tgl.toISOString().slice(0, 10) === t;
    if (!sah) {
      ctx.addIssue({ code: "custom", message: `${label} tidak valid (format YYYY-MM-DD).` });
      return z.NEVER;
    }
    return t;
  }).prefault(null);

/** Tanggal wajib diisi (format YYYY-MM-DD). */
export const tanggalWajib = (label: string) =>
  tanggalOpsional(label).transform((v, ctx) => {
    if (v === null) {
      ctx.addIssue({ code: "custom", message: `${label} wajib diisi.` });
      return z.NEVER;
    }
    return v;
  });

/** Batas atas tanggal "tidak boleh di masa depan": besok (toleransi selisih zona waktu server dan pengguna). */
export function batasBesok(): string {
  return new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10);
}
