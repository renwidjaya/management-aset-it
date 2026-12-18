// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { FilterPemeliharaan } from "@/features/pemeliharaan/types";
import { ambilString, bacaHalaman, bacaId, pilihDari, type ParamUrl } from "@/lib/utils/pagination";
import { STATUS_PEMELIHARAAN } from "@/lib/validations/pemeliharaan";

export function bacaFilterPemeliharaan(sp: ParamUrl) {
  const { halaman, perHalaman, offset } = bacaHalaman(sp);
  const q = ambilString(sp.q);
  const status = pilihDari(ambilString(sp.status), STATUS_PEMELIHARAAN);
  const idAset = bacaId(ambilString(sp.aset)) ?? undefined;
  const filter: FilterPemeliharaan = { q, status, idAset, limit: perHalaman, offset };
  return { filter, halaman, perHalaman, q, status, idAset };
}
