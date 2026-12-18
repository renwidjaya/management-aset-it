// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { DataTable, type Kolom } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/states";
import { TombolHapus } from "@/components/shared/tombol-hapus";
import { DialogLokasi } from "@/features/lokasi/components/dialog-lokasi";
import { labelLokasi, type LokasiDto } from "@/features/lokasi/types";
import { ambilString, bacaHalaman, type ParamUrl } from "@/lib/utils/pagination";
import { hapusLokasiAksi } from "@/server/actions/lokasi.actions";
import { wajibIzinHalaman } from "@/server/permissions";
import { daftarLokasi } from "@/server/services/lokasi.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Lokasi Aset" };

export default async function HalamanLokasi({ searchParams }: { searchParams: Promise<ParamUrl> }) {
  await wajibIzinHalaman("lokasi.kelola");
  const sp = await searchParams;
  const { halaman, perHalaman, offset } = bacaHalaman(sp);
  const q = ambilString(sp.q);
  const { data, total } = await daftarLokasi({ q, limit: perHalaman, offset });

  const kolom: Kolom<LokasiDto>[] = [
    { kunci: "lokasi", judul: "Lokasi", render: (l) => <span className="font-medium">{labelLokasi(l)}</span> },
    { kunci: "keterangan", judul: "Keterangan", render: (l) => l.keterangan ?? <span className="text-neutral">-</span> },
    { kunci: "jumlah", judul: "Jumlah Aset", kelas: "text-right", render: (l) => l.jumlahAset },
    {
      kunci: "aksi",
      judul: "Aksi",
      kelas: "w-28 text-right",
      render: (l) => (
        <div className="flex justify-end gap-1">
          <DialogLokasi lokasi={l} />
          <TombolHapus
            ikonSaja
            aksi={hapusLokasiAksi.bind(null, l.id)}
            judul={`Hapus lokasi ${labelLokasi(l)}?`}
            deskripsi={l.jumlahAset > 0 ? "Lokasi yang masih dipakai aset tidak dapat dihapus." : "Tindakan ini tidak dapat dibatalkan."}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader judul="Lokasi Aset" deskripsi="Master lokasi penempatan: cabang, gedung, lantai, dan ruangan." aksi={<DialogLokasi />} />
      <div className="mb-4">
        <SearchInput placeholder="Cari cabang, gedung, ruangan..." />
      </div>
      <DataTable
        kolom={kolom}
        data={data}
        kunciBaris={(l) => l.id}
        kosong={<EmptyState judul={q ? "Lokasi tidak ditemukan" : "Belum ada lokasi"} deskripsi={q ? "Coba kata kunci lain." : "Tambahkan lokasi pertama dengan tombol di kanan atas."} />}
      />
      <Pagination halaman={halaman} perHalaman={perHalaman} total={total} basePath="/lokasi-aset" query={{ q }} />
    </>
  );
}
