// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, idDariParam } from "@/lib/utils/route";
import { skemaPenggunaUbah } from "@/lib/validations/pengguna";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/pengguna.service";

export const dynamic = "force-dynamic";

type Konteks = { params: Promise<{ id: string }> };

export function GET(_request: Request, { params }: Konteks) {
  return bungkusRoute(async () => {
    await wajibIzin("pengguna.kelola");
    return sukses(await layanan.ambilPengguna(idDariParam((await params).id)));
  });
}

export function PUT(request: Request, { params }: Konteks) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("pengguna.kelola");
    const id = idDariParam((await params).id);
    const data = skemaPenggunaUbah.parse(await bacaBadanJson(request));
    await layanan.ubahPengguna(id, data, aktor);
    return sukses(await layanan.ambilPengguna(id));
  });
}

export function DELETE(_request: Request, { params }: Konteks) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("pengguna.kelola");
    await layanan.hapusPengguna(idDariParam((await params).id), aktor);
    return sukses({ pesan: "Pengguna berhasil dihapus." });
  });
}
