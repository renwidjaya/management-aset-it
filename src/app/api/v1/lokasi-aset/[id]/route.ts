// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, idDariParam } from "@/lib/utils/route";
import { skemaLokasi } from "@/lib/validations/lokasi";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/lokasi.service";

export const dynamic = "force-dynamic";

type Konteks = { params: Promise<{ id: string }> };

export function GET(_request: Request, { params }: Konteks) {
  return bungkusRoute(async () => {
    await wajibIzin("aset.lihat");
    return sukses(await layanan.ambilLokasi(idDariParam((await params).id)));
  });
}

export function PUT(request: Request, { params }: Konteks) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("lokasi.kelola");
    const id = idDariParam((await params).id);
    await layanan.ubahLokasi(id, skemaLokasi.parse(await bacaBadanJson(request)), aktor);
    return sukses(await layanan.ambilLokasi(id));
  });
}

export function DELETE(_request: Request, { params }: Konteks) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("lokasi.kelola");
    await layanan.hapusLokasi(idDariParam((await params).id), aktor);
    return sukses({ pesan: "Lokasi berhasil dihapus." });
  });
}
