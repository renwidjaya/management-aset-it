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
import { TombolHapus } from "@/components/shared/tombol-hapus";
import { Badge } from "@/components/ui/badge";
import { varianTombol } from "@/components/ui/button";
import { bacaFilterPeminjaman } from "@/features/peminjaman/query";
import { dapatDihapus, masihDipinjam, terlambat, type PeminjamanDto } from "@/features/peminjaman/types";
import { formatTanggal, hariIni } from "@/lib/utils/format";
import type { ParamUrl } from "@/lib/utils/pagination";
import { hapusPeminjamanAksi } from "@/server/actions/peminjaman.actions";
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
      kelas: "w-28 text-right",
      render: (p) => (
        <div className="flex justify-end gap-1">
          <Link href={`/peminjaman/${p.id}`} aria-label={`Detail peminjaman ${p.kodeAset}`} title="Detail" className={varianTombol({ varian: "hantu", ukuran: "ikon" })}>
            <Eye className="h-4 w-4" />
          </Link>
          {bolehKelola && dapatDihapus(p) ? (
            <TombolHapus
              ikonSaja
              aksi={hapusPeminjamanAksi.bind(null, p.id)}
              judul={`Hapus peminjaman ${p.kodeAset}?`}
              deskripsi={
                masihDipinjam(p)
                  ? "Aset ini masih dipinjam. Bila dihapus, aset otomatis kembali berstatus Tersedia. Catatan persetujuan, komentar, dan audit tetap tersimpan."
                  : "Peminjaman ini dihapus dari daftar. Catatan persetujuan, komentar, dan audit tetap tersimpan."
              }
            />
          ) : null}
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
      <FilterBar>
        <SearchInput placeholder="Cari peminjam, tujuan, atau aset..." />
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
      </FilterBar>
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
