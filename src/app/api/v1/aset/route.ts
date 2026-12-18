// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { bacaFilterAset } from "@/features/aset/query";
import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, queryDariRequest } from "@/lib/utils/route";
import { skemaAset } from "@/lib/validations/aset";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/aset.service";

export const dynamic = "force-dynamic";

/** GET /api/v1/aset?q=&kategori=&lokasi=&kondisi=&status=&halaman=&perHalaman= */
export function GET(request: Request) {
  return bungkusRoute(async () => {
    await wajibIzin("aset.lihat");
    const { filter, halaman, perHalaman } = bacaFilterAset(queryDariRequest(request));
    const { data, total } = await layanan.daftarAset(filter);
    return sukses(data, { halaman, perHalaman, total });
  });
}

/** POST /api/v1/aset (Admin) */
export function POST(request: Request) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("aset.kelola");
    const id = await layanan.buatAset(skemaAset.parse(await bacaBadanJson(request)), aktor);
    return sukses(await layanan.ambilAset(id), undefined, 201);
  });
}
