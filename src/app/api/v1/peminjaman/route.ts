// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { bacaFilterPeminjaman } from "@/features/peminjaman/query";
import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, queryDariRequest } from "@/lib/utils/route";
import { skemaPeminjamanBaru } from "@/lib/validations/peminjaman";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/peminjaman.service";

export const dynamic = "force-dynamic";

/** GET /api/v1/peminjaman?q=&status=&aset=&halaman=&perHalaman= */
export function GET(request: Request) {
  return bungkusRoute(async () => {
    await wajibIzin("peminjaman.lihat");
    const { filter, halaman, perHalaman } = bacaFilterPeminjaman(queryDariRequest(request));
    const { data, total } = await layanan.daftarPeminjaman(filter);
    return sukses(data, { halaman, perHalaman, total });
  });
}

/** POST /api/v1/peminjaman (Admin): membuat Draft. */
export function POST(request: Request) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("peminjaman.kelola");
    const id = await layanan.buatPeminjaman(skemaPeminjamanBaru.parse(await bacaBadanJson(request)), aktor);
    return sukses(await layanan.ambilPeminjaman(id), undefined, 201);
  });
}
