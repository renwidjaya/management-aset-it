// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import { ZodError } from "zod";
import { AppError } from "@/lib/utils/errors";
import { logger } from "@/lib/utils/logger";
import type { HasilAksi } from "@/types/aksi";

/** Ubah ZodError menjadi { namaBidang: pesanPertama }. */
export function galatDariZod(error: ZodError): Record<string, string> {
  const hasil: Record<string, string> = {};
  for (const isu of error.issues) {
    const kunci = isu.path.join(".") || "_";
    hasil[kunci] ??= isu.message;
  }
  return hasil;
}

/**
 * Menjalankan isi server action dan mengubah error apa pun menjadi HasilAksi
 * yang aman untuk klien (tanpa detail internal).
 */
export async function bungkusAksi<T = undefined>(
  isi: () => Promise<{ pesan?: string; data?: T } | void>,
): Promise<HasilAksi<T>> {
  try {
    const hasil = await isi();
    return { sukses: true, pesan: hasil?.pesan, data: hasil?.data };
  } catch (error) {
    if (error instanceof ZodError) {
      return { sukses: false, pesan: "Data yang dikirim tidak valid.", galat: galatDariZod(error) };
    }
    if (error instanceof AppError) {
      return { sukses: false, pesan: error.message };
    }
    logger.error("Server action gagal", { error });
    return { sukses: false, pesan: "Terjadi kesalahan pada server. Coba lagi." };
  }
}
