// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { ambilString, bacaHalaman } from "@/lib/utils/pagination";
import { bacaBadanJson, bungkusRoute, queryDariRequest } from "@/lib/utils/route";
import { skemaLokasi } from "@/lib/validations/lokasi";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/lokasi.service";

export const dynamic = "force-dynamic";

/** GET /api/v1/lokasi-aset?q=&halaman=&perHalaman= (Admin dan Kepala Cabang boleh membaca) */
export function GET(request: Request) {
  return bungkusRoute(async () => {
    await wajibIzin("aset.lihat");
    const sp = queryDariRequest(request);
    const { halaman, perHalaman, offset } = bacaHalaman(sp);
    const { data, total } = await layanan.daftarLokasi({ q: ambilString(sp.q), limit: perHalaman, offset });
    return sukses(data, { halaman, perHalaman, total });
  });
}

/** POST /api/v1/lokasi-aset (Admin) */
export function POST(request: Request) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("lokasi.kelola");
    const id = await layanan.buatLokasi(skemaLokasi.parse(await bacaBadanJson(request)), aktor);
    return sukses(await layanan.ambilLokasi(id), undefined, 201);
  });
}
