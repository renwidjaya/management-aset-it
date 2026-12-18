// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { ambilString, bacaHalaman } from "@/lib/utils/pagination";
import { bacaBadanJson, bungkusRoute, queryDariRequest } from "@/lib/utils/route";
import { skemaKategori } from "@/lib/validations/kategori";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/kategori.service";

export const dynamic = "force-dynamic";

/** GET /api/v1/kategori-aset?q=&halaman=&perHalaman= (Admin dan Kepala Cabang boleh membaca) */
export function GET(request: Request) {
  return bungkusRoute(async () => {
    await wajibIzin("aset.lihat");
    const sp = queryDariRequest(request);
    const { halaman, perHalaman, offset } = bacaHalaman(sp);
    const { data, total } = await layanan.daftarKategori({ q: ambilString(sp.q), limit: perHalaman, offset });
    return sukses(data, { halaman, perHalaman, total });
  });
}

/** POST /api/v1/kategori-aset (Admin) */
export function POST(request: Request) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("kategori.kelola");
    const id = await layanan.buatKategori(skemaKategori.parse(await bacaBadanJson(request)), aktor);
    return sukses(await layanan.ambilKategori(id), undefined, 201);
  });
}
