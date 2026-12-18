// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { AsetDetailDto } from "@/features/aset/types";
import type { InputAset } from "@/lib/validations/aset";

/** Bidang aset yang dicatat di riwayat_aset ketika berubah. */
export const BIDANG_RIWAYAT = [
  "kodeAset",
  "namaAset",
  "idKategori",
  "idLokasi",
  "merek",
  "model",
  "nomorSeri",
  "spesifikasi",
  "kondisi",
  "keteranganKondisi",
  "lokasi",
  "penanggungJawab",
  "tanggalPembelian",
  "nilaiBeli",
  "nilaiJual",
  "masaAset",
  "statusAset",
] as const satisfies readonly (keyof InputAset)[];

/** Kondisi Layak tidak memiliki keterangan kondisi. */
export function normalisasiInput(input: InputAset): InputAset {
  return input.kondisi === "layak" ? { ...input, keteranganKondisi: null } : input;
}

/** Mengubah detail dari database menjadi bentuk input agar bisa dibandingkan dengan input baru. */
export function keInputAset(d: AsetDetailDto): InputAset {
  return {
    kodeAset: d.kode,
    namaAset: d.nama,
    idKategori: d.idKategori,
    idLokasi: d.idLokasi,
    merek: d.merek,
    model: d.model,
    nomorSeri: d.nomorSeri,
    spesifikasi: d.spesifikasi,
    kondisi: d.kondisi,
    keteranganKondisi: d.keteranganKondisi,
    lokasi: d.lokasiTeks,
    penanggungJawab: d.penanggungJawab,
    tanggalPembelian: d.tanggalPembelian,
    nilaiBeli: d.nilaiBeli === null ? null : Number(d.nilaiBeli),
    nilaiJual: d.nilaiJual === null ? null : Number(d.nilaiJual),
    masaAset: d.masaAset,
    statusAset: d.status === "nonaktif" ? "nonaktif" : "tersedia",
  };
}

export interface Perubahan {
  dataLama: Record<string, unknown>;
  dataBaru: Record<string, unknown>;
}

/** Hanya bidang yang berubah; null bila tidak ada perubahan. */
export function hitungPerubahan(lama: InputAset, baru: InputAset): Perubahan | null {
  const dataLama: Record<string, unknown> = {};
  const dataBaru: Record<string, unknown> = {};
  for (const bidang of BIDANG_RIWAYAT) {
    if (lama[bidang] !== baru[bidang]) {
      dataLama[bidang] = lama[bidang];
      dataBaru[bidang] = baru[bidang];
    }
  }
  return Object.keys(dataBaru).length === 0 ? null : { dataLama, dataBaru };
}

/** Cuplikan seluruh bidang riwayat untuk catatan "dibuat" / "dihapus". */
export function cuplikan(d: InputAset): Record<string, unknown> {
  return Object.fromEntries(BIDANG_RIWAYAT.map((b) => [b, d[b]]));
}
