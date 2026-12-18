// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { z } from "zod";
import { angkaOpsional, batasBesok, idWajib, tanggalWajib, teksOpsional, teksWajib } from "@/lib/validations/umum";

export const skemaLaporPemeliharaan = z
  .object({
    idAset: idWajib("Aset"),
    tanggalLaporan: tanggalWajib("Tanggal laporan"),
    deskripsi: teksWajib("Deskripsi masalah", 2000),
  })
  .superRefine((d, ctx) => {
    if (d.tanggalLaporan > batasBesok()) {
      ctx.addIssue({ code: "custom", path: ["tanggalLaporan"], message: "Tanggal laporan tidak boleh di masa depan." });
    }
  });

export const skemaSelesaiPemeliharaan = z
  .object({
    tanggalSelesai: tanggalWajib("Tanggal selesai"),
    biaya: angkaOpsional("Biaya"),
    kondisiSetelah: z.enum(["layak", "tidak_layak"], { error: "Kondisi setelah perbaikan wajib dipilih." }),
    keteranganKondisi: teksOpsional("Keterangan kondisi", 2000),
  })
  .superRefine((d, ctx) => {
    if (d.kondisiSetelah === "tidak_layak" && !d.keteranganKondisi) {
      ctx.addIssue({ code: "custom", path: ["keteranganKondisi"], message: "Keterangan wajib diisi jika aset masih Tidak Layak." });
    }
    if (d.tanggalSelesai > batasBesok()) {
      ctx.addIssue({ code: "custom", path: ["tanggalSelesai"], message: "Tanggal selesai tidak boleh di masa depan." });
    }
  });

export const STATUS_PEMELIHARAAN = ["dilaporkan", "diproses", "selesai", "dibatalkan"] as const;

export type InputLaporPemeliharaan = z.output<typeof skemaLaporPemeliharaan>;
export type InputSelesaiPemeliharaan = z.output<typeof skemaSelesaiPemeliharaan>;
