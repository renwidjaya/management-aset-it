// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, idDariParam } from "@/lib/utils/route";
import { skemaAset } from "@/lib/validations/aset";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/aset.service";

export const dynamic = "force-dynamic";

type Konteks = { params: Promise<{ id: string }> };

export function GET(_request: Request, { params }: Konteks) {
  return bungkusRoute(async () => {
    await wajibIzin("aset.lihat");
    return sukses(await layanan.ambilAset(idDariParam((await params).id)));
  });
}

export function PUT(request: Request, { params }: Konteks) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("aset.kelola");
    const id = idDariParam((await params).id);
    await layanan.ubahAset(id, skemaAset.parse(await bacaBadanJson(request)), aktor);
    return sukses(await layanan.ambilAset(id));
  });
}

export function DELETE(_request: Request, { params }: Konteks) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("aset.kelola");
    await layanan.hapusAset(idDariParam((await params).id), aktor);
    return sukses({ pesan: "Aset berhasil dihapus." });
  });
}
