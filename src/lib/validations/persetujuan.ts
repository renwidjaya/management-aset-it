// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { z } from "zod";
import { teksOpsional, teksWajib } from "@/lib/validations/umum";

export const KEPUTUSAN = ["APPROVED", "REJECTED", "REVISION_REQUESTED"] as const;

export const skemaKeputusan = z
  .object({
    keputusan: z.enum(KEPUTUSAN, { error: "Keputusan tidak valid." }),
    komentar: teksOpsional("Komentar", 2000),
  })
  .superRefine((d, ctx) => {
    // BR-09: tolak dan minta revisi wajib berkomentar
    if (d.keputusan !== "APPROVED" && !d.komentar) {
      ctx.addIssue({ code: "custom", path: ["komentar"], message: "Komentar wajib diisi untuk menolak atau meminta revisi." });
    }
  });

export const skemaKomentar = z.object({ isi: teksWajib("Komentar", 2000) });

export type InputKeputusan = z.output<typeof skemaKeputusan>;
export type InputKomentar = z.output<typeof skemaKomentar>;
