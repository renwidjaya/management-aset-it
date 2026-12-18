// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { bacaHalaman, bacaId, ambilString, pilihDari, type ParamUrl } from "@/lib/utils/pagination";
import { KONDISI_ASET, STATUS_ASET } from "@/lib/validations/aset";
import type { FilterAset } from "@/features/aset/types";

/** Membaca filter daftar aset dari query string (dipakai halaman dan REST agar konsisten). */
export function bacaFilterAset(sp: ParamUrl) {
  const { halaman, perHalaman, offset } = bacaHalaman(sp);
  const q = ambilString(sp.q);
  const kategori = bacaId(ambilString(sp.kategori)) ?? undefined;
  const lokasi = bacaId(ambilString(sp.lokasi)) ?? undefined;
  const kondisi = pilihDari(ambilString(sp.kondisi), KONDISI_ASET);
  const status = pilihDari(ambilString(sp.status), STATUS_ASET);
  const filter: FilterAset = { q, idKategori: kategori, idLokasi: lokasi, kondisi, status, limit: perHalaman, offset };
  return { filter, halaman, perHalaman, q, kategori, lokasi, kondisi, status };
}
