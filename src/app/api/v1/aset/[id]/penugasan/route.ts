// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, idDariParam } from "@/lib/utils/route";
import { skemaPenugasan } from "@/lib/validations/penugasan";
import { wajibIzin } from "@/server/permissions";
import * as asetLayanan from "@/server/services/aset.service";
import * as layanan from "@/server/services/penugasan.service";

export const dynamic = "force-dynamic";

/** POST /api/v1/aset/[id]/penugasan (Admin): ganti penanggung jawab dan catat riwayat. */
export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("penugasan.kelola");
    const id = idDariParam((await params).id);
    await layanan.tugaskanAset(id, skemaPenugasan.parse(await bacaBadanJson(request)), aktor);
    return sukses(await asetLayanan.ambilAset(id));
  });
}
