// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, idDariParam } from "@/lib/utils/route";
import { skemaPengembalian } from "@/lib/validations/peminjaman";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/peminjaman.service";

export const dynamic = "force-dynamic";

/** POST /api/v1/peminjaman/[id]/pengembalian (Admin) */
export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("peminjaman.kelola");
    const id = idDariParam((await params).id);
    await layanan.catatPengembalian(id, skemaPengembalian.parse(await bacaBadanJson(request)), aktor);
    return sukses(await layanan.ambilPeminjaman(id));
  });
}
