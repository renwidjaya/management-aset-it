// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { z } from "zod";
import { batasBesok, idWajib, tanggalWajib, teksOpsional, teksWajib } from "@/lib/validations/umum";

const badan = {
  namaPeminjam: teksWajib("Nama peminjam", 100),
  tujuan: teksWajib("Tujuan peminjaman", 2000),
  tanggalPinjam: tanggalWajib("Tanggal pinjam"),
  tanggalRencanaKembali: tanggalWajib("Tanggal rencana kembali"),
};

function cekTanggal(d: { tanggalPinjam: string; tanggalRencanaKembali: string }, ctx: z.RefinementCtx) {
  // BR-10
  if (d.tanggalRencanaKembali < d.tanggalPinjam) {
    ctx.addIssue({ code: "custom", path: ["tanggalRencanaKembali"], message: "Tanggal rencana kembali tidak boleh sebelum tanggal pinjam." });
  }
}

export const skemaPeminjamanBaru = z.object({ idAset: idWajib("Aset"), ...badan }).superRefine(cekTanggal);
/** Saat ubah, aset tidak dapat diganti. */
export const skemaPeminjamanUbah = z.object(badan).superRefine(cekTanggal);

export const skemaPengembalian = z
  .object({
    tanggalKembali: tanggalWajib("Tanggal kembali"),
    kondisiKembali: z.enum(["layak", "tidak_layak"], { error: "Kondisi saat kembali wajib dipilih." }),
    keteranganKembali: teksOpsional("Keterangan", 2000),
  })
  .superRefine((d, ctx) => {
    if (d.kondisiKembali === "tidak_layak" && !d.keteranganKembali) {
      ctx.addIssue({ code: "custom", path: ["keteranganKembali"], message: "Keterangan wajib diisi jika aset kembali Tidak Layak." });
    }
    if (d.tanggalKembali > batasBesok()) {
      ctx.addIssue({ code: "custom", path: ["tanggalKembali"], message: "Tanggal kembali tidak boleh di masa depan." });
    }
  });

export const STATUS_PEMINJAMAN = ["DRAFT", "PENDING", "APPROVED", "REJECTED", "REVISION_REQUESTED", "CANCELLED"] as const;

export type InputPeminjamanBaru = z.output<typeof skemaPeminjamanBaru>;
export type InputPeminjamanUbah = z.output<typeof skemaPeminjamanUbah>;
export type InputPengembalian = z.output<typeof skemaPengembalian>;
