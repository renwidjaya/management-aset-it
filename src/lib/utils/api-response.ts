// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/lib/utils/errors";
import { logger } from "@/lib/utils/logger";

export interface MetaHalaman {
  halaman: number;
  perHalaman: number;
  total: number;
}

export function sukses<T>(data: T, meta?: MetaHalaman, status = 200): NextResponse {
  return NextResponse.json({ sukses: true, data, ...(meta ? { meta } : {}) }, { status });
}

/**
 * Mengubah error apa pun menjadi respons seragam.
 * Error tak dikenal dicatat di server dan dikembalikan sebagai pesan generik.
 */
export function gagal(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        sukses: false,
        error: {
          kode: "VALIDASI_GAGAL",
          pesan: "Data yang dikirim tidak valid.",
          detail: error.issues.map((isu) => ({ bidang: isu.path.join("."), pesan: isu.message })),
        },
      },
      { status: 422 },
    );
  }
  if (error instanceof AppError) {
    return NextResponse.json(
      { sukses: false, error: { kode: error.kode, pesan: error.message, ...(error.detail ? { detail: error.detail } : {}) } },
      { status: error.status },
    );
  }
  logger.error("Error tak terduga", { error });
  return NextResponse.json(
    { sukses: false, error: { kode: "KESALAHAN_SERVER", pesan: "Terjadi kesalahan pada server." } },
    { status: 500 },
  );
}
