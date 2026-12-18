// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { Eye, Pencil, Plus } from "lucide-react";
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
import { bacaFilterAset } from "@/features/aset/query";
import type { AsetRingkasDto } from "@/features/aset/types";
import type { ParamUrl } from "@/lib/utils/pagination";
import { hapusAsetAksi } from "@/server/actions/aset.actions";
import { bolehkah, wajibIzinHalaman } from "@/server/permissions";
import { daftarAset } from "@/server/services/aset.service";
import { opsiKategori } from "@/server/services/kategori.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Manajemen Aset" };

export default async function HalamanAset({ searchParams }: { searchParams: Promise<ParamUrl> }) {
  const sesi = await wajibIzinHalaman("aset.lihat");
  const { filter, halaman, perHalaman, q, kategori, kondisi, status } = bacaFilterAset(await searchParams);
  const [{ data, total }, daftarKategori] = await Promise.all([daftarAset(filter), opsiKategori()]);
  const bolehKelola = bolehkah(sesi.peran, "aset.kelola");
  const adaFilter = !!(q || kategori || kondisi || status);

  const kolom: Kolom<AsetRingkasDto>[] = [
    {
      kunci: "kode",
      judul: "Kode",
      render: (a) => (
        <Link href={`/aset/${a.id}`} className="whitespace-nowrap font-semibold text-primary hover:underline">
          {a.kode}
        </Link>
      ),
    },
    {
      kunci: "nama",
      judul: "Aset",
      render: (a) => (
        <div>
          <p className="font-medium">{a.nama}</p>
          <p className="text-xs text-neutral">{[a.merek, a.model].filter(Boolean).join(" ") || "-"}</p>
        </div>
      ),
    },
    { kunci: "kategori", judul: "Kategori", render: (a) => a.kategori },
    { kunci: "kondisi", judul: "Kondisi", render: (a) => <StatusBadge status={a.kondisi} /> },
    { kunci: "status", judul: "Status", render: (a) => <StatusBadge status={a.status} /> },
    { kunci: "lokasi", judul: "Lokasi", render: (a) => a.lokasi ?? <span className="text-neutral">-</span> },
    { kunci: "pj", judul: "Penanggung Jawab", render: (a) => a.penanggungJawab ?? <span className="text-neutral">-</span> },
    {
      kunci: "aksi",
      judul: "Aksi",
      kelas: "w-36 text-right",
      render: (a) => (
        <div className="flex justify-end gap-1">
          <Link href={`/aset/${a.id}`} aria-label={`Detail ${a.nama}`} title="Detail" className={varianTombol({ varian: "hantu", ukuran: "ikon" })}>
            <Eye className="h-4 w-4" />
          </Link>
          {bolehKelola ? (
            <>
              <Link href={`/aset/${a.id}/ubah`} aria-label={`Ubah ${a.nama}`} title="Ubah" className={varianTombol({ varian: "hantu", ukuran: "ikon" })}>
                <Pencil className="h-4 w-4" />
              </Link>
              <TombolHapus
                ikonSaja
                aksi={hapusAsetAksi.bind(null, a.id)}
                judul={`Hapus aset ${a.kode}?`}
                deskripsi="Aset disembunyikan dari daftar. Riwayat perubahannya tetap tersimpan."
              />
            </>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        judul="Manajemen Aset"
        deskripsi="Inventaris aset IT: komputer, laptop, printer, monitor, dan perangkat jaringan."
        aksi={
          bolehKelola ? (
            <Link href="/aset/baru" className={varianTombol()}>
              <Plus className="h-4 w-4" /> Tambah Aset
            </Link>
          ) : null
        }
      />
      <FilterBar>
        <SearchInput placeholder="Cari kode, nama, merek, nomor seri..." />
        <FilterDropdown nama="kategori" label="Kategori" opsi={daftarKategori.map((k) => ({ nilai: String(k.id), label: k.nama }))} />
        <FilterDropdown
          nama="kondisi"
          label="Kondisi"
          opsi={[
            { nilai: "layak", label: "Layak" },
            { nilai: "tidak_layak", label: "Tidak Layak" },
          ]}
        />
        <FilterDropdown
          nama="status"
          label="Status"
          opsi={[
            { nilai: "tersedia", label: "Tersedia" },
            { nilai: "dipinjam", label: "Dipinjam" },
            { nilai: "pemeliharaan", label: "Pemeliharaan" },
            { nilai: "nonaktif", label: "Nonaktif" },
          ]}
        />
      </FilterBar>
      <DataTable
        kolom={kolom}
        data={data}
        kunciBaris={(a) => a.id}
        kosong={
          <EmptyState
            judul={adaFilter ? "Aset tidak ditemukan" : "Belum ada aset"}
            deskripsi={adaFilter ? "Coba ubah kata kunci atau filter." : bolehKelola ? "Tambahkan aset pertama dengan tombol di kanan atas." : undefined}
          />
        }
      />
      <Pagination
        halaman={halaman}
        perHalaman={perHalaman}
        total={total}
        basePath="/aset"
        query={{ q, kategori: kategori ? String(kategori) : undefined, kondisi, status }}
      />
    </>
  );
}
