// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { DataTable, type Kolom } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/states";
import { TombolHapus } from "@/components/shared/tombol-hapus";
import { Badge } from "@/components/ui/badge";
import { DialogKategori } from "@/features/kategori/components/dialog-kategori";
import type { KategoriDto } from "@/features/kategori/types";
import { ambilString, bacaHalaman, type ParamUrl } from "@/lib/utils/pagination";
import { hapusKategoriAksi } from "@/server/actions/kategori.actions";
import { wajibIzinHalaman } from "@/server/permissions";
import { daftarKategori } from "@/server/services/kategori.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kategori Aset" };

export default async function HalamanKategori({ searchParams }: { searchParams: Promise<ParamUrl> }) {
  await wajibIzinHalaman("kategori.kelola");
  const sp = await searchParams;
  const { halaman, perHalaman, offset } = bacaHalaman(sp);
  const q = ambilString(sp.q);
  const { data, total } = await daftarKategori({ q, limit: perHalaman, offset });

  const kolom: Kolom<KategoriDto>[] = [
    { kunci: "kode", judul: "Kode", render: (k) => <Badge nada="info">{k.kode}</Badge> },
    { kunci: "nama", judul: "Nama", render: (k) => <span className="font-medium">{k.nama}</span> },
    { kunci: "keterangan", judul: "Keterangan", render: (k) => k.keterangan ?? <span className="text-neutral">-</span> },
    { kunci: "jumlah", judul: "Jumlah Aset", kelas: "text-right", render: (k) => k.jumlahAset },
    {
      kunci: "aksi",
      judul: "Aksi",
      kelas: "w-28 text-right",
      render: (k) => (
        <div className="flex justify-end gap-1">
          <DialogKategori kategori={k} />
          <TombolHapus
            ikonSaja
            aksi={hapusKategoriAksi.bind(null, k.id)}
            judul={`Hapus kategori ${k.nama}?`}
            deskripsi={k.jumlahAset > 0 ? "Kategori yang masih dipakai aset tidak dapat dihapus." : "Tindakan ini tidak dapat dibatalkan."}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader judul="Kategori Aset" deskripsi="Kelompok jenis aset IT, mis. Laptop, Printer, Perangkat Jaringan." aksi={<DialogKategori />} />
      <div className="mb-4">
        <SearchInput placeholder="Cari kode, nama, atau keterangan..." />
      </div>
      <DataTable
        kolom={kolom}
        data={data}
        kunciBaris={(k) => k.id}
        kosong={<EmptyState judul={q ? "Kategori tidak ditemukan" : "Belum ada kategori"} deskripsi={q ? "Coba kata kunci lain." : "Tambahkan kategori pertama dengan tombol di kanan atas."} />}
      />
      <Pagination halaman={halaman} perHalaman={perHalaman} total={total} basePath="/kategori-aset" query={{ q }} />
    </>
  );
}
