// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { Eye, Plus } from "lucide-react";
import Link from "next/link";
import { DataTable, type Kolom } from "@/components/shared/data-table";
import { FilterDropdown } from "@/components/shared/filter-dropdown";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { varianTombol } from "@/components/ui/button";
import { bacaFilterPeminjaman } from "@/features/peminjaman/query";
import { terlambat, type PeminjamanDto } from "@/features/peminjaman/types";
import { formatTanggal, hariIni } from "@/lib/utils/format";
import type { ParamUrl } from "@/lib/utils/pagination";
import { bolehkah, wajibIzinHalaman } from "@/server/permissions";
import { daftarPeminjaman } from "@/server/services/peminjaman.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Peminjaman Aset" };

export default async function HalamanPeminjaman({ searchParams }: { searchParams: Promise<ParamUrl> }) {
  const sesi = await wajibIzinHalaman("peminjaman.lihat");
  const { filter, halaman, perHalaman, q, status } = bacaFilterPeminjaman(await searchParams);
  const { data, total } = await daftarPeminjaman(filter);
  const bolehKelola = bolehkah(sesi.peran, "peminjaman.kelola");
  const sekarang = hariIni();

  const kolom: Kolom<PeminjamanDto>[] = [
    {
      kunci: "aset",
      judul: "Aset",
      render: (p) => (
        <Link href={`/peminjaman/${p.id}`} className="font-medium text-primary hover:underline">
          {p.kodeAset} · {p.namaAset}
        </Link>
      ),
    },
    { kunci: "peminjam", judul: "Peminjam", render: (p) => p.namaPeminjam },
    { kunci: "pinjam", judul: "Tanggal Pinjam", render: (p) => formatTanggal(p.tanggalPinjam) },
    {
      kunci: "rencana",
      judul: "Rencana Kembali",
      render: (p) => (
        <span className="inline-flex flex-wrap items-center gap-2">
          {formatTanggal(p.tanggalRencanaKembali)}
          {terlambat(p, sekarang) ? <Badge nada="bahaya">Terlambat</Badge> : null}
        </span>
      ),
    },
    { kunci: "kembali", judul: "Dikembalikan", render: (p) => (p.tanggalKembali ? formatTanggal(p.tanggalKembali) : <span className="text-neutral">-</span>) },
    { kunci: "status", judul: "Status", render: (p) => <StatusBadge status={p.status} /> },
    {
      kunci: "aksi",
      judul: "Aksi",
      kelas: "w-20 text-right",
      render: (p) => (
        <div className="flex justify-end">
          <Link href={`/peminjaman/${p.id}`} aria-label={`Detail peminjaman ${p.kodeAset}`} title="Detail" className={varianTombol({ varian: "hantu", ukuran: "ikon" })}>
            <Eye className="h-4 w-4" />
          </Link>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        judul="Peminjaman Aset"
        deskripsi="Pengajuan peminjaman aset dan pencatatan pengembalian."
        aksi={
          bolehKelola ? (
            <Link href="/peminjaman/baru" className={varianTombol()}>
              <Plus className="h-4 w-4" /> Buat Peminjaman
            </Link>
          ) : null
        }
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <SearchInput placeholder="Cari peminjam, tujuan, kode atau nama aset..." />
        <FilterDropdown
          nama="status"
          label="Status"
          opsi={[
            { nilai: "DRAFT", label: "Draft" },
            { nilai: "PENDING", label: "Menunggu Persetujuan" },
            { nilai: "APPROVED", label: "Disetujui" },
            { nilai: "REJECTED", label: "Ditolak" },
            { nilai: "REVISION_REQUESTED", label: "Perlu Revisi" },
            { nilai: "CANCELLED", label: "Dibatalkan" },
          ]}
        />
      </div>
      <DataTable
        kolom={kolom}
        data={data}
        kunciBaris={(p) => p.id}
        kosong={<EmptyState judul={q || status ? "Peminjaman tidak ditemukan" : "Belum ada peminjaman"} deskripsi={q || status ? "Coba ubah kata kunci atau filter." : undefined} />}
      />
      <Pagination halaman={halaman} perHalaman={perHalaman} total={total} basePath="/peminjaman" query={{ q, status }} />
    </>
  );
}
