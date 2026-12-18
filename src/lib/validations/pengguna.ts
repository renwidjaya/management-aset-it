// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { z } from "zod";
import { teksWajib } from "@/lib/validations/umum";

/** Password baru: min 10 karakter, ada huruf dan angka, maks 72 byte (batas bcrypt). */
export const skemaPasswordBaru = z
  .string()
  .min(10, "Password minimal 10 karakter.")
  .refine((v) => Buffer.byteLength(v, "utf8") <= 72, "Password terlalu panjang (maksimal 72 byte).")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Password harus mengandung huruf dan angka.");

export const skemaUsername = z
  .string()
  .trim()
  .min(3, "Username minimal 3 karakter.")
  .max(50, "Username maksimal 50 karakter.")
  .regex(/^[A-Za-z0-9._-]+$/, "Username hanya boleh huruf, angka, titik, garis bawah, dan strip.");

const peran = z.enum(["admin", "kepala_cabang"], { error: "Peran tidak valid." });
const aktif = z.union([z.boolean(), z.enum(["true", "false"]).transform((v) => v === "true")]);

export const skemaPenggunaBaru = z.object({
  nama: teksWajib("Nama", 100).min(3, "Nama minimal 3 karakter."),
  username: skemaUsername,
  password: skemaPasswordBaru,
  peran,
  aktif: aktif.default(true),
});

/** Saat ubah, password boleh kosong (= tidak diganti). */
export const skemaPenggunaUbah = z.object({
  nama: teksWajib("Nama", 100).min(3, "Nama minimal 3 karakter."),
  username: skemaUsername,
  password: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => (typeof v === "string" && v !== "" ? v : null))
    .pipe(skemaPasswordBaru.nullable()),
  peran,
  aktif,
});

export type InputPenggunaBaru = z.output<typeof skemaPenggunaBaru>;
export type InputPenggunaUbah = z.output<typeof skemaPenggunaUbah>;
export type FormPenggunaBaru = z.input<typeof skemaPenggunaBaru>;
export type FormPenggunaUbah = z.input<typeof skemaPenggunaUbah>;
