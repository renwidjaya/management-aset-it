// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, idDariParam } from "@/lib/utils/route";
import { skemaKeputusan } from "@/lib/validations/persetujuan";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/peminjaman.service";
import * as persetujuan from "@/server/services/persetujuan.service";

export const dynamic = "force-dynamic";

/** POST /api/v1/peminjaman/[id]/keputusan (Kepala Cabang): { keputusan, komentar? } */
export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("persetujuan.putuskan");
    const id = idDariParam((await params).id);
    await persetujuan.putuskanPeminjaman(id, skemaKeputusan.parse(await bacaBadanJson(request)), aktor);
    return sukses(await layanan.ambilPeminjaman(id));
  });
}
