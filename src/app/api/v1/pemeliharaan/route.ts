// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { bacaFilterPemeliharaan } from "@/features/pemeliharaan/query";
import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, queryDariRequest } from "@/lib/utils/route";
import { skemaLaporPemeliharaan } from "@/lib/validations/pemeliharaan";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/pemeliharaan.service";

export const dynamic = "force-dynamic";

/** GET /api/v1/pemeliharaan?q=&status=&aset=&halaman=&perHalaman= */
export function GET(request: Request) {
  return bungkusRoute(async () => {
    await wajibIzin("pemeliharaan.lihat");
    const { filter, halaman, perHalaman } = bacaFilterPemeliharaan(queryDariRequest(request));
    const { data, total } = await layanan.daftarPemeliharaan(filter);
    return sukses(data, { halaman, perHalaman, total });
  });
}

/** POST /api/v1/pemeliharaan (Admin): lapor; aset menjadi status pemeliharaan. */
export function POST(request: Request) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("pemeliharaan.kelola");
    const id = await layanan.laporPemeliharaan(skemaLaporPemeliharaan.parse(await bacaBadanJson(request)), aktor);
    return sukses(await layanan.ambilPemeliharaan(id), undefined, 201);
  });
}
