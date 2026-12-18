// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bungkusRoute } from "@/lib/utils/route";
import { wajibIzin } from "@/server/permissions";
import { ambilDashboard } from "@/server/services/dashboard.service";

export const dynamic = "force-dynamic";

/** GET /api/v1/dashboard: ringkasan, distribusi per kategori, aktivitas terbaru. */
export function GET() {
  return bungkusRoute(async () => {
    await wajibIzin("dashboard.lihat");
    return sukses(await ambilDashboard());
  });
}
