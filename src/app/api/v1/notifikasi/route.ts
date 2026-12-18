// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bungkusRoute } from "@/lib/utils/route";
import { wajibIzin } from "@/server/permissions";
import { ambilNotifikasi } from "@/server/services/notifikasi.service";

export const dynamic = "force-dynamic";

/** GET /api/v1/notifikasi: isi lonceng di header (isi berbeda per peran). */
export function GET() {
  return bungkusRoute(async () => {
    const sesi = await wajibIzin("dashboard.lihat");
    return sukses(await ambilNotifikasi(sesi));
  });
}
