// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { Eye, Plus } from "lucide-react";
import Link from "next/link";
import { DataTable, type Kolom } from "@/components/shared/data-table";
import { FilterDropdown } from "@/components/shared/filter-dropdown";
import { FilterBar } from "@/components/shared/filter-bar";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { varianTombol } from "@/components/ui/button";
import { bacaFilterPemeliharaan } from "@/features/pemeliharaan/query";
import type { PemeliharaanDto } from "@/features/pemeliharaan/types";
import { formatRupiah, formatTanggal } from "@/lib/utils/format";
import type { ParamUrl } from "@/lib/utils/pagination";
import { bolehkah, wajibIzinHalaman } from "@/server/permissions";
import { daftarPemeliharaan } from "@/server/services/pemeliharaan.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pemeliharaan Aset" };

export default async function HalamanPemeliharaan({ searchParams }: { searchParams: Promise<ParamUrl> }) {
  const sesi = await wajibIzinHalaman("pemeliharaan.lihat");
  const { filter, halaman, perHalaman, q, status } = bacaFilterPemeliharaan(await searchParams);
  const { data, total } = await daftarPemeliharaan(filter);
  const bolehKelola = bolehkah(sesi.peran, "pemeliharaan.kelola");

  const kolom: Kolom<PemeliharaanDto>[] = [
    {
      kunci: "aset",
      judul: "Aset",
      render: (p) => (
        <Link href={`/pemeliharaan/${p.id}`} className="font-medium text-primary hover:underline">
          {p.kodeAset} · {p.namaAset}
        </Link>
      ),
    },
    { kunci: "deskripsi", judul: "Masalah", render: (p) => <span className="line-clamp-2 max-w-md">{p.deskripsi}</span> },
    { kunci: "lapor", judul: "Dilaporkan", render: (p) => formatTanggal(p.tanggalLaporan) },
    { kunci: "selesai", judul: "Selesai", render: (p) => (p.tanggalSelesai ? formatTanggal(p.tanggalSelesai) : <span className="text-neutral">-</span>) },
    { kunci: "biaya", judul: "Biaya", render: (p) => (p.biaya !== null ? formatRupiah(p.biaya) : <span className="text-neutral">-</span>) },
    { kunci: "status", judul: "Status", render: (p) => <StatusBadge status={p.status} /> },
    {
      kunci: "aksi",
      judul: "Aksi",
      kelas: "w-20 text-right",
      render: (p) => (
        <div className="flex justify-end">
          <Link href={`/pemeliharaan/${p.id}`} aria-label={`Detail pemeliharaan ${p.kodeAset}`} title="Detail" className={varianTombol({ varian: "hantu", ukuran: "ikon" })}>
            <Eye className="h-4 w-4" />
          </Link>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        judul="Pemeliharaan Aset"
        deskripsi="Laporan kerusakan, proses perbaikan, dan biaya pemeliharaan."
        aksi={
          bolehKelola ? (
            <Link href="/pemeliharaan/baru" className={varianTombol()}>
              <Plus className="h-4 w-4" /> Laporkan Pemeliharaan
            </Link>
          ) : null
        }
      />
      <FilterBar>
        <SearchInput placeholder="Cari masalah, kode atau nama aset..." />
        <FilterDropdown
          nama="status"
          label="Status"
          opsi={[
            { nilai: "dilaporkan", label: "Dilaporkan" },
            { nilai: "diproses", label: "Diproses" },
            { nilai: "selesai", label: "Selesai" },
            { nilai: "dibatalkan", label: "Dibatalkan" },
          ]}
        />
      </FilterBar>
      <DataTable
        kolom={kolom}
        data={data}
        kunciBaris={(p) => p.id}
        kosong={<EmptyState judul={q || status ? "Data tidak ditemukan" : "Belum ada pemeliharaan"} deskripsi={q || status ? "Coba ubah kata kunci atau filter." : undefined} />}
      />
      <Pagination halaman={halaman} perHalaman={perHalaman} total={total} basePath="/pemeliharaan" query={{ q, status }} />
    </>
  );
}
