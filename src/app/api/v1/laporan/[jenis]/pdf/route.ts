// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { NextResponse } from "next/server";
import { bacaFilterLaporan } from "@/features/laporan/query";
import { adalahJenisLaporan } from "@/features/laporan/types";
import { TidakDitemukanError } from "@/lib/utils/errors";
import { sekarangWib } from "@/lib/utils/format";
import { bungkusRoute, queryDariRequest } from "@/lib/utils/route";
import { wajibIzin } from "@/server/permissions";
import { buatPdfLaporan } from "@/server/pdf/laporan-pdf";
import { bangunLaporan, catatCetak } from "@/server/services/laporan.service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** GET /api/v1/laporan/{jenis}/pdf: unduh PDF dan catat ke laporan_aset. */
export function GET(request: Request, { params }: { params: Promise<{ jenis: string }> }) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("laporan.cetak");
    const { jenis } = await params;
    if (!adalahJenisLaporan(jenis)) throw new TidakDitemukanError("Jenis laporan tidak dikenal.");
    const laporan = await bangunLaporan(jenis, bacaFilterLaporan(jenis, queryDariRequest(request)));
    const waktuCetak = sekarangWib();
    const pdf = await buatPdfLaporan(laporan, { dicetakOleh: aktor.nama, waktuCetak });
    await catatCetak(laporan, aktor);
    // Nama berkas disusun dari nilai yang sudah divalidasi (jenis) dan tanggal, bukan dari input pengguna.
    const nama = `laporan-${jenis}-${waktuCetak.slice(0, 10).replaceAll("-", "")}.pdf`;
    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${nama}"`,
        "Cache-Control": "no-store",
      },
    });
  });
}
