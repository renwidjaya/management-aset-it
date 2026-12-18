// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, idDariParam } from "@/lib/utils/route";
import { skemaKomentar } from "@/lib/validations/persetujuan";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/komentar.service";
import * as peminjaman from "@/server/services/peminjaman.service";

export const dynamic = "force-dynamic";

export function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return bungkusRoute(async () => {
    await wajibIzin("peminjaman.lihat");
    const id = idDariParam((await params).id);
    await peminjaman.ambilPeminjaman(id);
    return sukses(await layanan.daftarKomentarPeminjaman(id));
  });
}

/** POST { isi } (Admin dan Kepala Cabang) */
export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("komentar.tulis");
    const id = idDariParam((await params).id);
    await layanan.tambahKomentarPeminjaman(id, skemaKomentar.parse(await bacaBadanJson(request)), aktor);
    return sukses(await layanan.daftarKomentarPeminjaman(id), undefined, 201);
  });
}
