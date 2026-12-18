// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { z } from "zod";
import { teksOpsional, teksWajib } from "@/lib/validations/umum";

export const skemaPenugasan = z.object({
  penanggungJawab: teksWajib("Penanggung jawab", 100),
  catatan: teksOpsional("Catatan", 500),
});

export type InputPenugasan = z.output<typeof skemaPenugasan>;
