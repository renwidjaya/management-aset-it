// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { Pencil, Plus } from "lucide-react";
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
import { varianTombol } from "@/components/ui/button";
import type { PenggunaDto } from "@/features/pengguna/types";
import { formatTanggal } from "@/lib/utils/format";
import { ambilString, bacaHalaman, pilihDari, type ParamUrl } from "@/lib/utils/pagination";
import { hapusPenggunaAksi } from "@/server/actions/pengguna.actions";
import { wajibIzinHalaman } from "@/server/permissions";
import { daftarPengguna } from "@/server/services/pengguna.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pengguna" };

export default async function HalamanPengguna({ searchParams }: { searchParams: Promise<ParamUrl> }) {
  const sesi = await wajibIzinHalaman("pengguna.kelola");
  const sp = await searchParams;
  const { halaman, perHalaman, offset } = bacaHalaman(sp);
  const q = ambilString(sp.q);
  const peran = pilihDari(ambilString(sp.peran), ["admin", "kepala_cabang"] as const);
  const status = pilihDari(ambilString(sp.status), ["aktif", "nonaktif"] as const);

  const { data, total } = await daftarPengguna({
    q,
    peran,
    aktif: status === undefined ? undefined : status === "aktif",
    limit: perHalaman,
    offset,
  });

  const kolom: Kolom<PenggunaDto>[] = [
    {
      kunci: "nama",
      judul: "Nama",
      render: (p) => (
        <div>
          <p className="font-medium">{p.nama}</p>
          <p className="text-xs text-neutral">@{p.username}</p>
        </div>
      ),
    },
    { kunci: "peran", judul: "Peran", render: (p) => <StatusBadge status={p.peran} /> },
    { kunci: "status", judul: "Status", render: (p) => <StatusBadge status={p.aktif ? "aktif" : "nonaktif"} /> },
    { kunci: "dibuat", judul: "Dibuat", render: (p) => formatTanggal(p.dibuat) },
    {
      kunci: "aksi",
      judul: "Aksi",
      kelas: "w-32 text-right",
      render: (p) => (
        <div className="flex justify-end gap-1">
          <Link href={`/pengguna/${p.id}/ubah`} aria-label={`Ubah ${p.nama}`} title="Ubah" className={varianTombol({ varian: "hantu", ukuran: "ikon" })}>
            <Pencil className="h-4 w-4" />
          </Link>
          {p.id !== sesi.id ? (
            <TombolHapus
              ikonSaja
              aksi={hapusPenggunaAksi.bind(null, p.id)}
              judul={`Hapus pengguna ${p.nama}?`}
              deskripsi="Akun akan dinonaktifkan dan tidak dapat login lagi. Riwayat transaksinya tetap tersimpan."
            />
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        judul="Pengguna"
        deskripsi="Kelola akun Admin dan Kepala Cabang."
        aksi={
          <Link href="/pengguna/baru" className={varianTombol()}>
            <Plus className="h-4 w-4" /> Tambah Pengguna
          </Link>
        }
      />
      <FilterBar>
        <SearchInput placeholder="Cari nama atau username..." />
        <FilterDropdown
          nama="peran"
          label="Peran"
          opsi={[
            { nilai: "admin", label: "Admin" },
            { nilai: "kepala_cabang", label: "Kepala Cabang" },
          ]}
        />
        <FilterDropdown
          nama="status"
          label="Status"
          opsi={[
            { nilai: "aktif", label: "Aktif" },
            { nilai: "nonaktif", label: "Nonaktif" },
          ]}
        />
      </FilterBar>
      <DataTable
        kolom={kolom}
        data={data}
        kunciBaris={(p) => p.id}
        kosong={<EmptyState judul="Pengguna tidak ditemukan" deskripsi="Coba ubah kata kunci atau filter." />}
      />
      <Pagination halaman={halaman} perHalaman={perHalaman} total={total} basePath="/pengguna" query={{ q, peran, status }} />
    </>
  );
}
