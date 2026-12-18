// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bungkusRoute, idDariParam } from "@/lib/utils/route";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/peminjaman.service";
import * as persetujuan from "@/server/services/persetujuan.service";

export const dynamic = "force-dynamic";

/** GET /api/v1/peminjaman/[id]/persetujuan: riwayat keputusan (terbaru dahulu). */
export function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return bungkusRoute(async () => {
    await wajibIzin("peminjaman.lihat");
    const id = idDariParam((await params).id);
    await layanan.ambilPeminjaman(id);
    return sukses(await persetujuan.daftarPersetujuan(id));
  });
}
