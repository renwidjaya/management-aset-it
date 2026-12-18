// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { z } from "zod";
import { teksOpsional, teksWajib } from "@/lib/validations/umum";

export const skemaKategori = z.object({
  kode: teksWajib("Kode kategori", 20)
    .regex(/^[A-Za-z0-9_-]+$/, "Kode hanya boleh huruf, angka, strip, dan garis bawah.")
    .transform((v) => v.toUpperCase()),
  nama: teksWajib("Nama kategori", 100),
  keterangan: teksOpsional("Keterangan", 2000),
});

export type InputKategori = z.output<typeof skemaKategori>;
