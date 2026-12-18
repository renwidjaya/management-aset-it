// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute, idDariParam } from "@/lib/utils/route";
import { skemaPeminjamanUbah } from "@/lib/validations/peminjaman";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/peminjaman.service";

export const dynamic = "force-dynamic";

type Konteks = { params: Promise<{ id: string }> };

export function GET(_request: Request, { params }: Konteks) {
  return bungkusRoute(async () => {
    await wajibIzin("peminjaman.lihat");
    return sukses(await layanan.ambilPeminjaman(idDariParam((await params).id)));
  });
}

/** PUT: hanya saat Draft / Perlu Revisi (Admin). */
export function PUT(request: Request, { params }: Konteks) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("peminjaman.kelola");
    const id = idDariParam((await params).id);
    await layanan.ubahPeminjaman(id, skemaPeminjamanUbah.parse(await bacaBadanJson(request)), aktor);
    return sukses(await layanan.ambilPeminjaman(id));
  });
}
