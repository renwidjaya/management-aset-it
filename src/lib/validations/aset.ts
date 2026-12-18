// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { z } from "zod";
import { angkaOpsional, batasBesok, idOpsional, idWajib, tanggalOpsional, teksOpsional, teksWajib } from "@/lib/validations/umum";

export const skemaAset = z
  .object({
    kodeAset: teksWajib("Kode aset", 30).regex(
      /^[A-Za-z0-9._/-]+$/,
      "Kode aset hanya boleh huruf, angka, titik, garis miring, strip, dan garis bawah.",
    ),
    namaAset: teksWajib("Nama aset", 120),
    idKategori: idWajib("Kategori"),
    idLokasi: idOpsional("Lokasi"),
    merek: teksOpsional("Merek", 80),
    model: teksOpsional("Model", 80),
    nomorSeri: teksOpsional("Nomor seri", 100),
    spesifikasi: teksOpsional("Spesifikasi", 5000),
    kondisi: z.enum(["layak", "tidak_layak"], { error: "Kondisi wajib dipilih." }),
    keteranganKondisi: teksOpsional("Keterangan kondisi", 2000),
    lokasi: teksOpsional("Keterangan lokasi", 100),
    penanggungJawab: teksOpsional("Penanggung jawab", 100),
    tanggalPembelian: tanggalOpsional("Tanggal pembelian"),
    nilaiBeli: angkaOpsional("Nilai beli"),
    nilaiJual: angkaOpsional("Nilai jual"),
    masaAset: angkaOpsional("Masa aset (bulan)", { min: 1, max: 1200, bulat: true }),
    statusAset: z.enum(["tersedia", "nonaktif"], { error: "Status tidak valid." }).default("tersedia"),
  })
  .superRefine((d, ctx) => {
    if (d.kondisi === "tidak_layak" && !d.keteranganKondisi) {
      ctx.addIssue({ code: "custom", path: ["keteranganKondisi"], message: "Keterangan wajib diisi jika kondisi Tidak Layak." });
    }
    if (d.tanggalPembelian && d.tanggalPembelian > batasBesok()) {
      ctx.addIssue({ code: "custom", path: ["tanggalPembelian"], message: "Tanggal pembelian tidak boleh di masa depan." });
    }
  });

export type InputAset = z.output<typeof skemaAset>;
export type FormAsetInput = z.input<typeof skemaAset>;

export const KONDISI_ASET = ["layak", "tidak_layak"] as const;
export const STATUS_ASET = ["tersedia", "dipinjam", "pemeliharaan", "nonaktif"] as const;
