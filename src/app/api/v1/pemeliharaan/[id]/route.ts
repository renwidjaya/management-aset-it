// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bungkusRoute, idDariParam } from "@/lib/utils/route";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/pemeliharaan.service";

export const dynamic = "force-dynamic";

export function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return bungkusRoute(async () => {
    await wajibIzin("pemeliharaan.lihat");
    return sukses(await layanan.ambilPemeliharaan(idDariParam((await params).id)));
  });
}
