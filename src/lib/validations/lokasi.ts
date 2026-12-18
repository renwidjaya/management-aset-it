// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { z } from "zod";
import { teksOpsional, teksWajib } from "@/lib/validations/umum";

export const skemaLokasi = z.object({
  cabang: teksWajib("Cabang", 100),
  gedung: teksOpsional("Gedung", 100),
  lantai: teksOpsional("Lantai", 30),
  ruangan: teksOpsional("Ruangan", 100),
  keterangan: teksOpsional("Keterangan", 2000),
});

export type InputLokasi = z.output<typeof skemaLokasi>;
