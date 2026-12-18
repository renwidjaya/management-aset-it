// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, idDariParam } from "@/lib/utils/route";
import { skemaKategori } from "@/lib/validations/kategori";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/kategori.service";

export const dynamic = "force-dynamic";

type Konteks = { params: Promise<{ id: string }> };

export function GET(_request: Request, { params }: Konteks) {
  return bungkusRoute(async () => {
    await wajibIzin("aset.lihat");
    return sukses(await layanan.ambilKategori(idDariParam((await params).id)));
  });
}

export function PUT(request: Request, { params }: Konteks) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("kategori.kelola");
    const id = idDariParam((await params).id);
    await layanan.ubahKategori(id, skemaKategori.parse(await bacaBadanJson(request)), aktor);
    return sukses(await layanan.ambilKategori(id));
  });
}

export function DELETE(_request: Request, { params }: Konteks) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("kategori.kelola");
    await layanan.hapusKategori(idDariParam((await params).id), aktor);
    return sukses({ pesan: "Kategori berhasil dihapus." });
  });
}
