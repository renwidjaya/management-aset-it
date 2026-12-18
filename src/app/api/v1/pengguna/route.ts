// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { ambilString, bacaHalaman, pilihDari } from "@/lib/utils/pagination";
import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, queryDariRequest } from "@/lib/utils/route";
import { skemaPenggunaBaru } from "@/lib/validations/pengguna";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/pengguna.service";

export const dynamic = "force-dynamic";

/** GET /api/v1/pengguna?q=&peran=&status=&halaman=&perHalaman= */
export function GET(request: Request) {
  return bungkusRoute(async () => {
    await wajibIzin("pengguna.kelola");
    const sp = queryDariRequest(request);
    const { halaman, perHalaman, offset } = bacaHalaman(sp);
    const status = pilihDari(ambilString(sp.status), ["aktif", "nonaktif"] as const);
    const { data, total } = await layanan.daftarPengguna({
      q: ambilString(sp.q),
      peran: pilihDari(ambilString(sp.peran), ["admin", "kepala_cabang"] as const),
      aktif: status === undefined ? undefined : status === "aktif",
      limit: perHalaman,
      offset,
    });
    return sukses(data, { halaman, perHalaman, total });
  });
}

/** POST /api/v1/pengguna */
export function POST(request: Request) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("pengguna.kelola");
    const data = skemaPenggunaBaru.parse(await bacaBadanJson(request));
    const id = await layanan.buatPengguna(data, aktor);
    return sukses(await layanan.ambilPengguna(id), undefined, 201);
  });
}
