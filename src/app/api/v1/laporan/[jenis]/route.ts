// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { bacaFilterLaporan } from "@/features/laporan/query";
import { adalahJenisLaporan } from "@/features/laporan/types";
import { sukses } from "@/lib/utils/api-response";
import { TidakDitemukanError } from "@/lib/utils/errors";
import { bungkusRoute, queryDariRequest } from "@/lib/utils/route";
import { wajibIzin } from "@/server/permissions";
import { bangunLaporan } from "@/server/services/laporan.service";

export const dynamic = "force-dynamic";

/** GET /api/v1/laporan/{jenis}?q=&dari=&sampai=&kategori=&status=&kondisi= */
export function GET(request: Request, { params }: { params: Promise<{ jenis: string }> }) {
  return bungkusRoute(async () => {
    await wajibIzin("laporan.lihat");
    const { jenis } = await params;
    if (!adalahJenisLaporan(jenis)) throw new TidakDitemukanError("Jenis laporan tidak dikenal.");
    return sukses(await bangunLaporan(jenis, bacaFilterLaporan(jenis, queryDariRequest(request))));
  });
}
