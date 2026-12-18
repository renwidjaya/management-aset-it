// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bungkusRoute, idDariParam } from "@/lib/utils/route";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/aset.service";

export const dynamic = "force-dynamic";

/** GET /api/v1/aset/[id]/riwayat */
export function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return bungkusRoute(async () => {
    await wajibIzin("riwayat.lihat");
    const id = idDariParam((await params).id);
    await layanan.ambilAset(id); // 404 bila aset tidak ada / sudah dihapus
    return sukses(await layanan.daftarRiwayatAset(id, 100));
  });
}
