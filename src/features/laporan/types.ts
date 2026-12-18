// @copy right
// @renwidjaya
// www.renwidjaya.my.id

export const JENIS_LAPORAN = ["inventaris", "kategori", "kondisi", "lokasi", "penugasan", "peminjaman", "persetujuan", "pemeliharaan"] as const;
export type JenisLaporan = (typeof JENIS_LAPORAN)[number];

interface Opsi {
  nilai: string;
  label: string;
}

/** Menentukan filter apa yang berlaku untuk tiap laporan (dipakai form, parser URL, dan repository). */
export interface MetaLaporan {
  judul: string;
  deskripsi: string;
  /** Nama bidang tanggal yang disaring; null = laporan berupa kondisi saat ini (tanpa filter tanggal). */
  tanggal: string | null;
  status: { label: string; opsi: Opsi[] } | null;
  kategori: boolean;
  kondisi: boolean;
}

const STATUS_ASET: Opsi[] = [
  { nilai: "tersedia", label: "Tersedia" },
  { nilai: "dipinjam", label: "Dipinjam" },
  { nilai: "pemeliharaan", label: "Pemeliharaan" },
  { nilai: "nonaktif", label: "Nonaktif" },
];

export const META_LAPORAN: Record<JenisLaporan, MetaLaporan> = {
  inventaris: {
    judul: "Laporan Inventaris Aset",
    deskripsi: "Daftar seluruh aset IT beserta kondisi, status, lokasi, dan nilai.",
    tanggal: "Tanggal input",
    status: { label: "Status aset", opsi: STATUS_ASET },
    kategori: true,
    kondisi: true,
  },
  kategori: {
    judul: "Laporan Aset per Kategori",
    deskripsi: "Jumlah aset, kondisi, dan nilai beli untuk setiap kategori.",
    tanggal: null,
    status: null,
    kategori: false,
    kondisi: false,
  },
  kondisi: {
    judul: "Laporan Kondisi Aset",
    deskripsi: "Aset berdasarkan kondisi fisik; aset tidak layak ditampilkan lebih dahulu.",
    tanggal: "Tanggal input",
    status: { label: "Status aset", opsi: STATUS_ASET },
    kategori: true,
    kondisi: true,
  },
  lokasi: {
    judul: "Laporan Aset per Lokasi",
    deskripsi: "Jumlah aset dan kondisinya di setiap lokasi.",
    tanggal: null,
    status: { label: "Status aset", opsi: STATUS_ASET },
    kategori: true,
    kondisi: true,
  },
  penugasan: {
    judul: "Laporan Penugasan Aset",
    deskripsi: "Riwayat perubahan penanggung jawab aset.",
    tanggal: "Tanggal penugasan",
    status: null,
    kategori: true,
    kondisi: false,
  },
  peminjaman: {
    judul: "Laporan Peminjaman Aset",
    deskripsi: "Pengajuan dan pengembalian peminjaman aset.",
    tanggal: "Tanggal pinjam",
    status: {
      label: "Status peminjaman",
      opsi: [
        { nilai: "DRAFT", label: "Draft" },
        { nilai: "PENDING", label: "Menunggu Persetujuan" },
        { nilai: "APPROVED", label: "Disetujui" },
        { nilai: "REJECTED", label: "Ditolak" },
        { nilai: "REVISION_REQUESTED", label: "Perlu Revisi" },
        { nilai: "CANCELLED", label: "Dibatalkan" },
      ],
    },
    kategori: true,
    kondisi: false,
  },
  persetujuan: {
    judul: "Laporan Persetujuan Peminjaman",
    deskripsi: "Keputusan Kepala Cabang atas pengajuan peminjaman.",
    tanggal: "Tanggal keputusan",
    status: {
      label: "Keputusan",
      opsi: [
        { nilai: "APPROVED", label: "Disetujui" },
        { nilai: "REJECTED", label: "Ditolak" },
        { nilai: "REVISION_REQUESTED", label: "Perlu Revisi" },
      ],
    },
    kategori: true,
    kondisi: false,
  },
  pemeliharaan: {
    judul: "Laporan Pemeliharaan Aset",
    deskripsi: "Laporan kerusakan, proses perbaikan, dan biaya pemeliharaan.",
    tanggal: "Tanggal laporan",
    status: {
      label: "Status pemeliharaan",
      opsi: [
        { nilai: "dilaporkan", label: "Dilaporkan" },
        { nilai: "diproses", label: "Diproses" },
        { nilai: "selesai", label: "Selesai" },
        { nilai: "dibatalkan", label: "Dibatalkan" },
      ],
    },
    kategori: true,
    kondisi: false,
  },
};

export interface FilterLaporan {
  /** YYYY-MM-DD */
  dari?: string;
  sampai?: string;
  idKategori?: number;
  status?: string;
  kondisi?: "layak" | "tidak_layak";
  q?: string;
}

export interface KolomLaporan {
  judul: string;
  /** Bobot lebar relatif (dipakai PDF). */
  bobot?: number;
  rata?: "kiri" | "kanan";
}

export interface LaporanDto {
  jenis: JenisLaporan;
  judul: string;
  /** Ringkasan filter yang dipakai, mis. "Periode ... · Kategori: Laptop". */
  filterInfo: string;
  kolom: KolomLaporan[];
  baris: string[][];
  ringkasan: { label: string; nilai: string }[];
  /** True bila data dipotong pada batas baris. */
  terpotong: boolean;
}

export const BATAS_BARIS_LAPORAN = 5000;

export function adalahJenisLaporan(nilai: string | undefined): nilai is JenisLaporan {
  return (JENIS_LAPORAN as readonly string[]).includes(nilai ?? "");
}
