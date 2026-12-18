// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { FilterPeminjaman } from "@/features/peminjaman/types";
import { ambilString, bacaHalaman, bacaId, pilihDari, type ParamUrl } from "@/lib/utils/pagination";
import { STATUS_PEMINJAMAN } from "@/lib/validations/peminjaman";

export function bacaFilterPeminjaman(sp: ParamUrl) {
  const { halaman, perHalaman, offset } = bacaHalaman(sp);
  const q = ambilString(sp.q);
  const status = pilihDari(ambilString(sp.status), STATUS_PEMINJAMAN);
  const idAset = bacaId(ambilString(sp.aset)) ?? undefined;
  const filter: FilterPeminjaman = { q, status, idAset, limit: perHalaman, offset };
  return { filter, halaman, perHalaman, q, status, idAset };
}
