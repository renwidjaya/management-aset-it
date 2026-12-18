// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { META_LAPORAN, type FilterLaporan, type JenisLaporan } from "@/features/laporan/types";
import { ambilString, bacaId, type ParamUrl } from "@/lib/utils/pagination";

function tanggalSah(nilai: string | undefined): string | undefined {
  if (!nilai || !/^\d{4}-\d{2}-\d{2}$/.test(nilai)) return undefined;
  const t = new Date(`${nilai}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === nilai ? nilai : undefined;
}

/**
 * Membaca filter laporan dari query string. Hanya filter yang berlaku untuk jenis laporan
 * tersebut yang diambil; nilai tidak sah diabaikan (tidak pernah dimasukkan ke SQL mentah).
 */
export function bacaFilterLaporan(jenis: JenisLaporan, sp: ParamUrl): FilterLaporan {
  const meta = META_LAPORAN[jenis];
  const f: FilterLaporan = {};
  const q = ambilString(sp.q);
  if (q) f.q = q.slice(0, 100);
  if (meta.tanggal) {
    let dari = tanggalSah(ambilString(sp.dari));
    let sampai = tanggalSah(ambilString(sp.sampai));
    if (dari && sampai && dari > sampai) [dari, sampai] = [sampai, dari];
    if (dari) f.dari = dari;
    if (sampai) f.sampai = sampai;
  }
  if (meta.kategori) {
    const k = bacaId(ambilString(sp.kategori));
    if (k) f.idKategori = k;
  }
  if (meta.status) {
    const s = ambilString(sp.status);
    if (meta.status.opsi.some((o) => o.nilai === s)) f.status = s;
  }
  if (meta.kondisi) {
    const k = ambilString(sp.kondisi);
    if (k === "layak" || k === "tidak_layak") f.kondisi = k;
  }
  return f;
}

/** Query string kanonik dari filter (untuk tautan PDF dan pencatatan cetak). */
export function filterKeQuery(f: FilterLaporan): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.dari) p.set("dari", f.dari);
  if (f.sampai) p.set("sampai", f.sampai);
  if (f.idKategori) p.set("kategori", String(f.idKategori));
  if (f.status) p.set("status", f.status);
  if (f.kondisi) p.set("kondisi", f.kondisi);
  return p.toString();
}
