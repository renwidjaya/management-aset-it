// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, idDariParam } from "@/lib/utils/route";
import { skemaKomentar } from "@/lib/validations/persetujuan";
import { wajibIzin } from "@/server/permissions";
import * as aset from "@/server/services/aset.service";
import * as layanan from "@/server/services/komentar.service";

export const dynamic = "force-dynamic";

export function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return bungkusRoute(async () => {
    await wajibIzin("aset.lihat");
    const id = idDariParam((await params).id);
    await aset.ambilAset(id);
    return sukses(await layanan.daftarKomentarAset(id));
  });
}

/** POST { isi } (Admin dan Kepala Cabang) */
export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("komentar.tulis");
    const id = idDariParam((await params).id);
    await layanan.tambahKomentarAset(id, skemaKomentar.parse(await bacaBadanJson(request)), aktor);
    return sukses(await layanan.daftarKomentarAset(id), undefined, 201);
  });
}
