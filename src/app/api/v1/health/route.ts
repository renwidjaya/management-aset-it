// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { NextResponse } from "next/server";
import { cekKoneksiDb } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Pemeriksaan kesehatan aplikasi. Tidak membuka detail internal. */
export async function GET() {
  const status = await cekKoneksiDb();
  return NextResponse.json(
    { sukses: status.terhubung, data: { aplikasi: "ok", database: status.terhubung ? "terhubung" : "tidak_terhubung" } },
    { status: status.terhubung ? 200 : 503 },
  );
}
