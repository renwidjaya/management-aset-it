// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { z } from "zod";
import { skemaPasswordBaru } from "@/lib/validations/pengguna";

export const skemaGantiPassword = z
  .object({
    passwordLama: z.string({ error: "Kata sandi saat ini wajib diisi." }).min(1, "Kata sandi saat ini wajib diisi.").max(200, "Kata sandi terlalu panjang."),
    passwordBaru: skemaPasswordBaru,
    konfirmasi: z.string({ error: "Konfirmasi kata sandi wajib diisi." }).min(1, "Konfirmasi kata sandi wajib diisi."),
  })
  .superRefine((d, ctx) => {
    if (d.konfirmasi !== d.passwordBaru) {
      ctx.addIssue({ code: "custom", path: ["konfirmasi"], message: "Konfirmasi tidak sama dengan kata sandi baru." });
    }
    if (d.passwordBaru === d.passwordLama) {
      ctx.addIssue({ code: "custom", path: ["passwordBaru"], message: "Kata sandi baru harus berbeda dari yang lama." });
    }
  });

export type InputGantiPassword = z.output<typeof skemaGantiPassword>;
