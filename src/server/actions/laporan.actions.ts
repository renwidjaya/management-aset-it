// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use server";

import { adalahJenisLaporan, META_LAPORAN } from "@/features/laporan/types";
import { bacaFilterLaporan } from "@/features/laporan/query";
import { bungkusAksi } from "@/server/actions/helper";
import { ValidasiError } from "@/lib/utils/errors";
import { wajibIzin } from "@/server/permissions";
import { catatCetak, ringkasFilter } from "@/server/services/laporan.service";
import type { HasilAksi } from "@/types/aksi";

/** Dipanggil tombol Cetak sebelum window.print(): mencatat pencetakan di laporan_aset. */
export async function catatCetakAksi(jenis: string, query: string): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("laporan.cetak");
    if (!adalahJenisLaporan(jenis)) throw new ValidasiError("Jenis laporan tidak dikenal.");
    const filter = bacaFilterLaporan(jenis, Object.fromEntries(new URLSearchParams(query.slice(0, 1000))));
    await catatCetak({ jenis, judul: META_LAPORAN[jenis].judul, filterInfo: await ringkasFilter(jenis, filter) }, aktor);
  });
}
