// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bungkusRoute } from "@/lib/utils/route";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/persetujuan.service";

export const dynamic = "force-dynamic";

/** GET /api/v1/persetujuan (Kepala Cabang): pengajuan menunggu dan keputusan terbaru. */
export function GET() {
  return bungkusRoute(async () => {
    await wajibIzin("persetujuan.lihat");
    const [menunggu, terbaru] = await Promise.all([layanan.daftarMenunggu(), layanan.daftarKeputusanTerbaru(20)]);
    return sukses({ menunggu: menunggu.data, keputusanTerbaru: terbaru });
  });
}
