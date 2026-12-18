// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, idDariParam } from "@/lib/utils/route";
import { skemaSelesaiPemeliharaan } from "@/lib/validations/pemeliharaan";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/pemeliharaan.service";

export const dynamic = "force-dynamic";

/** POST /api/v1/pemeliharaan/[id]/selesai (Admin) */
export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("pemeliharaan.kelola");
    const id = idDariParam((await params).id);
    await layanan.selesaikanPemeliharaan(id, skemaSelesaiPemeliharaan.parse(await bacaBadanJson(request)), aktor);
    return sukses(await layanan.ambilPemeliharaan(id));
  });
}
