// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { NextResponse } from "next/server";
import { gagal } from "@/lib/utils/api-response";
import { bacaId, type ParamUrl } from "@/lib/utils/pagination";
import { TidakDitemukanError, ValidasiError } from "@/lib/utils/errors";

/** Membungkus handler agar semua error menjadi respons seragam. */
export function bungkusRoute(handler: () => Promise<NextResponse>): Promise<NextResponse> {
  return handler().catch((error: unknown) => gagal(error));
}

export function idDariParam(nilai: string): number {
  const id = bacaId(nilai);
  if (!id) throw new TidakDitemukanError();
  return id;
}

export async function bacaBadanJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ValidasiError("Badan permintaan harus berupa JSON yang valid.");
  }
}

export function queryDariRequest(request: Request): ParamUrl {
  const hasil: ParamUrl = {};
  new URL(request.url).searchParams.forEach((v, k) => {
    hasil[k] = v;
  });
  return hasil;
}
