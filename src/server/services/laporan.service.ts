// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import {
  BATAS_BARIS_LAPORAN,
  META_LAPORAN,
  type FilterLaporan,
  type JenisLaporan,
  type KolomLaporan,
  type LaporanDto,
} from "@/features/laporan/types";
import { formatRupiah, formatTanggal, formatWaktu } from "@/lib/utils/format";
import { catatAudit } from "@/server/repositories/audit.repository";
import * as repo from "@/server/repositories/laporan.repository";
import { opsiKategori } from "@/server/services/kategori.service";
import type { PenggunaSesi } from "@/types";

const ASET: Record<string, string> = { tersedia: "Tersedia", dipinjam: "Dipinjam", pemeliharaan: "Pemeliharaan", nonaktif: "Nonaktif" };
const KONDISI: Record<string, string> = { layak: "Layak", tidak_layak: "Tidak Layak" };
const PINJAM: Record<string, string> = {
  DRAFT: "Draft",
  PENDING: "Menunggu Persetujuan",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  REVISION_REQUESTED: "Perlu Revisi",
  CANCELLED: "Dibatalkan",
};
const KEPUTUSAN: Record<string, string> = { APPROVED: "Disetujui", REJECTED: "Ditolak", REVISION_REQUESTED: "Perlu Revisi" };
const RAWAT: Record<string, string> = { dilaporkan: "Dilaporkan", diproses: "Diproses", selesai: "Selesai", dibatalkan: "Dibatalkan" };

const teks = (v: unknown): string => (v === null || v === undefined || v === "" ? "-" : String(v));
const angka = (v: unknown): string => String(Number(v ?? 0));
const label = (peta: Record<string, string>, v: unknown): string => peta[String(v)] ?? teks(v);
const nilaiRp = (v: unknown): string => (v === null || v === undefined ? "-" : formatRupiah(Number(v)));
const tgl = (v: unknown): string => (v ? formatTanggal(String(v)) : "-");
const jumlah = (b: RowDataPacket[], kunci: string) => b.reduce((s, r) => s + Number(r[kunci] ?? 0), 0);

interface Hasil {
  kolom: KolomLaporan[];
  baris: string[][];
  ringkasan: { label: string; nilai: string }[];
}

type Pembangun = (rows: RowDataPacket[]) => Hasil;

const PEMBANGUN: Record<JenisLaporan, Pembangun> = {
  inventaris: (r) => ({
    kolom: [
      { judul: "No", bobot: 0.5, rata: "kanan" },
      { judul: "Kode", bobot: 1.3 },
      { judul: "Nama Aset", bobot: 2 },
      { judul: "Kategori", bobot: 1.3 },
      { judul: "Merek / Model", bobot: 1.6 },
      { judul: "Kondisi", bobot: 1 },
      { judul: "Status", bobot: 1.1 },
      { judul: "Lokasi", bobot: 1.5 },
      { judul: "Penanggung Jawab", bobot: 1.4 },
      { judul: "Nilai Beli", bobot: 1.3, rata: "kanan" },
    ],
    baris: r.map((x, i) => [
      String(i + 1),
      x.kode_aset,
      x.nama_aset,
      x.nama_kategori,
      [x.merek, x.model].filter(Boolean).join(" ") || "-",
      label(KONDISI, x.kondisi),
      label(ASET, x.status_aset),
      teks(x.lokasi),
      teks(x.penanggung_jawab),
      nilaiRp(x.nilai_beli),
    ]),
    ringkasan: [
      { label: "Total aset", nilai: String(r.length) },
      { label: "Total nilai beli", nilai: formatRupiah(jumlah(r, "nilai_beli")) },
    ],
  }),
  kategori: (r) => ({
    kolom: [
      { judul: "No", bobot: 0.5, rata: "kanan" },
      { judul: "Kode", bobot: 1 },
      { judul: "Kategori", bobot: 2.5 },
      { judul: "Jumlah Aset", bobot: 1.2, rata: "kanan" },
      { judul: "Layak", bobot: 1, rata: "kanan" },
      { judul: "Tidak Layak", bobot: 1.2, rata: "kanan" },
      { judul: "Dipinjam", bobot: 1.1, rata: "kanan" },
      { judul: "Total Nilai Beli", bobot: 1.8, rata: "kanan" },
    ],
    baris: r.map((x, i) => [String(i + 1), x.kode_kategori, x.nama_kategori, angka(x.total), angka(x.layak), angka(x.tidak_layak), angka(x.dipinjam), nilaiRp(x.nilai_beli)]),
    ringkasan: [
      { label: "Jumlah kategori", nilai: String(r.length) },
      { label: "Total aset", nilai: String(jumlah(r, "total")) },
      { label: "Total nilai beli", nilai: formatRupiah(jumlah(r, "nilai_beli")) },
    ],
  }),
  kondisi: (r) => ({
    kolom: [
      { judul: "No", bobot: 0.5, rata: "kanan" },
      { judul: "Kode", bobot: 1.3 },
      { judul: "Nama Aset", bobot: 2 },
      { judul: "Kategori", bobot: 1.4 },
      { judul: "Kondisi", bobot: 1.1 },
      { judul: "Keterangan Kondisi", bobot: 2.8 },
      { judul: "Status", bobot: 1.2 },
    ],
    baris: r.map((x, i) => [String(i + 1), x.kode_aset, x.nama_aset, x.nama_kategori, label(KONDISI, x.kondisi), teks(x.keterangan_kondisi), label(ASET, x.status_aset)]),
    ringkasan: [
      { label: "Total aset", nilai: String(r.length) },
      { label: "Layak", nilai: String(r.filter((x) => x.kondisi === "layak").length) },
      { label: "Tidak layak", nilai: String(r.filter((x) => x.kondisi === "tidak_layak").length) },
    ],
  }),
  lokasi: (r) => ({
    kolom: [
      { judul: "No", bobot: 0.5, rata: "kanan" },
      { judul: "Lokasi", bobot: 4 },
      { judul: "Jumlah Aset", bobot: 1.3, rata: "kanan" },
      { judul: "Layak", bobot: 1, rata: "kanan" },
      { judul: "Tidak Layak", bobot: 1.2, rata: "kanan" },
      { judul: "Dipinjam", bobot: 1.1, rata: "kanan" },
    ],
    baris: r.map((x, i) => [String(i + 1), x.lokasi, angka(x.total), angka(x.layak), angka(x.tidak_layak), angka(x.dipinjam)]),
    ringkasan: [
      { label: "Jumlah lokasi", nilai: String(r.length) },
      { label: "Total aset", nilai: String(jumlah(r, "total")) },
    ],
  }),
  penugasan: (r) => ({
    kolom: [
      { judul: "No", bobot: 0.5, rata: "kanan" },
      { judul: "Waktu", bobot: 1.6 },
      { judul: "Aset", bobot: 2.6 },
      { judul: "Dari", bobot: 1.5 },
      { judul: "Kepada", bobot: 1.5 },
      { judul: "Catatan", bobot: 2 },
      { judul: "Dicatat Oleh", bobot: 1.4 },
    ],
    baris: r.map((x, i) => [String(i + 1), formatWaktu(x.created_at), `${x.kode_aset} ${x.nama_aset}`, teks(x.dari), teks(x.ke), teks(x.catatan), x.nama_pengguna]),
    ringkasan: [{ label: "Total penugasan", nilai: String(r.length) }],
  }),
  peminjaman: (r) => ({
    kolom: [
      { judul: "No", bobot: 0.5, rata: "kanan" },
      { judul: "Tgl Pinjam", bobot: 1.3 },
      { judul: "Aset", bobot: 2.4 },
      { judul: "Peminjam", bobot: 1.4 },
      { judul: "Tujuan", bobot: 2 },
      { judul: "Rencana Kembali", bobot: 1.4 },
      { judul: "Tgl Kembali", bobot: 1.3 },
      { judul: "Status", bobot: 1.5 },
    ],
    baris: r.map((x, i) => [
      String(i + 1),
      tgl(x.tanggal_pinjam),
      `${x.kode_aset} ${x.nama_aset}`,
      x.nama_peminjam,
      x.tujuan,
      tgl(x.tanggal_rencana_kembali),
      tgl(x.tanggal_kembali),
      `${label(PINJAM, x.status)}${Number(x.terlambat) ? " (Terlambat)" : ""}`,
    ]),
    ringkasan: [
      { label: "Total pengajuan", nilai: String(r.length) },
      { label: "Disetujui", nilai: String(r.filter((x) => x.status === "APPROVED").length) },
      { label: "Belum dikembalikan", nilai: String(r.filter((x) => x.status === "APPROVED" && !x.tanggal_kembali).length) },
      { label: "Terlambat", nilai: String(r.filter((x) => Number(x.terlambat)).length) },
    ],
  }),
  persetujuan: (r) => ({
    kolom: [
      { judul: "No", bobot: 0.5, rata: "kanan" },
      { judul: "Waktu", bobot: 1.6 },
      { judul: "Aset", bobot: 2.4 },
      { judul: "Peminjam", bobot: 1.4 },
      { judul: "Keputusan", bobot: 1.3 },
      { judul: "Komentar", bobot: 2.6 },
      { judul: "Diputuskan Oleh", bobot: 1.5 },
    ],
    baris: r.map((x, i) => [String(i + 1), formatWaktu(x.created_at), `${x.kode_aset} ${x.nama_aset}`, x.nama_peminjam, label(KEPUTUSAN, x.keputusan), teks(x.komentar), x.nama_pengguna]),
    ringkasan: [
      { label: "Total keputusan", nilai: String(r.length) },
      { label: "Disetujui", nilai: String(r.filter((x) => x.keputusan === "APPROVED").length) },
      { label: "Ditolak", nilai: String(r.filter((x) => x.keputusan === "REJECTED").length) },
      { label: "Perlu revisi", nilai: String(r.filter((x) => x.keputusan === "REVISION_REQUESTED").length) },
    ],
  }),
  pemeliharaan: (r) => ({
    kolom: [
      { judul: "No", bobot: 0.5, rata: "kanan" },
      { judul: "Tgl Laporan", bobot: 1.3 },
      { judul: "Aset", bobot: 2.4 },
      { judul: "Masalah", bobot: 2.8 },
      { judul: "Tgl Selesai", bobot: 1.3 },
      { judul: "Biaya", bobot: 1.3, rata: "kanan" },
      { judul: "Status", bobot: 1.1 },
      { judul: "Pelapor", bobot: 1.3 },
    ],
    baris: r.map((x, i) => [String(i + 1), tgl(x.tanggal_laporan), `${x.kode_aset} ${x.nama_aset}`, x.deskripsi, tgl(x.tanggal_selesai), nilaiRp(x.biaya), label(RAWAT, x.status), x.nama_pengguna]),
    ringkasan: [
      { label: "Total laporan", nilai: String(r.length) },
      { label: "Selesai", nilai: String(r.filter((x) => x.status === "selesai").length) },
      { label: "Total biaya", nilai: formatRupiah(jumlah(r, "biaya")) },
    ],
  }),
};

const AMBIL: Record<JenisLaporan, (f: FilterLaporan) => Promise<RowDataPacket[]>> = {
  inventaris: repo.inventaris,
  kategori: repo.perKategori,
  kondisi: repo.kondisi,
  lokasi: repo.perLokasi,
  penugasan: repo.penugasan,
  peminjaman: repo.peminjaman,
  persetujuan: repo.persetujuan,
  pemeliharaan: repo.pemeliharaan,
};

/** Rangkuman filter yang dipakai, ditampilkan di kepala laporan. */
export async function ringkasFilter(jenis: JenisLaporan, f: FilterLaporan): Promise<string> {
  const meta = META_LAPORAN[jenis];
  const bagian: string[] = [];
  if (f.dari || f.sampai) {
    bagian.push(`${meta.tanggal ?? "Periode"}: ${f.dari ? formatTanggal(f.dari) : "awal"} – ${f.sampai ? formatTanggal(f.sampai) : "sekarang"}`);
  }
  if (f.idKategori) {
    const k = (await opsiKategori()).find((o) => o.id === f.idKategori);
    bagian.push(`Kategori: ${k?.nama ?? `#${f.idKategori}`}`);
  }
  if (f.status && meta.status) bagian.push(`${meta.status.label}: ${meta.status.opsi.find((o) => o.nilai === f.status)?.label ?? f.status}`);
  if (f.kondisi) bagian.push(`Kondisi: ${KONDISI[f.kondisi]}`);
  if (f.q) bagian.push(`Kata kunci: "${f.q}"`);
  return bagian.length ? bagian.join(" · ") : "Semua data";
}

export async function bangunLaporan(jenis: JenisLaporan, filter: FilterLaporan): Promise<LaporanDto> {
  const [rows, filterInfo] = await Promise.all([AMBIL[jenis](filter), ringkasFilter(jenis, filter)]);
  const terpotong = rows.length > BATAS_BARIS_LAPORAN;
  const data = terpotong ? rows.slice(0, BATAS_BARIS_LAPORAN) : rows;
  const hasil = PEMBANGUN[jenis](data);
  return { jenis, judul: META_LAPORAN[jenis].judul, filterInfo, terpotong, ...hasil };
}

/** Mencatat bahwa laporan dicetak/diunduh (tabel laporan_aset + audit). */
export async function catatCetak(laporan: Pick<LaporanDto, "jenis" | "judul" | "filterInfo">, aktor: PenggunaSesi): Promise<void> {
  await repo.catatLaporan({ idPengguna: aktor.id, judul: laporan.judul, filterInfo: laporan.filterInfo });
  await catatAudit({ idPengguna: aktor.id, aksi: "laporan_dicetak", entitas: "laporan", idEntitas: laporan.jenis });
}
