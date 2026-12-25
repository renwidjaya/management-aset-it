// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { Eye } from "lucide-react";
import Link from "next/link";
import { DataTable, type Kolom } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { TombolHapus } from "@/components/shared/tombol-hapus";
import { varianTombol } from "@/components/ui/button";
import type { PeminjamanDto } from "@/features/peminjaman/types";
import type { KeputusanTerbaruDto } from "@/features/persetujuan/types";
import { formatTanggal, formatWaktu } from "@/lib/utils/format";
import { hapusRiwayatKeputusanAksi } from "@/server/actions/persetujuan.actions";
import { wajibIzinHalaman } from "@/server/permissions";
import { daftarKeputusanTerbaru, daftarMenunggu } from "@/server/services/persetujuan.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Persetujuan" };

export default async function HalamanPersetujuan() {
  await wajibIzinHalaman("persetujuan.lihat");
  const [menunggu, terbaru] = await Promise.all([daftarMenunggu(), daftarKeputusanTerbaru(20)]);

  const kolomMenunggu: Kolom<PeminjamanDto>[] = [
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
    { kunci: "tujuan", judul: "Tujuan", render: (p) => <span className="line-clamp-2 max-w-sm">{p.tujuan}</span> },
    { kunci: "periode", judul: "Periode", render: (p) => `${formatTanggal(p.tanggalPinjam)} – ${formatTanggal(p.tanggalRencanaKembali)}` },
    { kunci: "pengaju", judul: "Diajukan", render: (p) => `${p.pengaju} · ${formatWaktu(p.diubah)}` },
    {
      kunci: "aksi",
      judul: "Aksi",
      kelas: "w-28 text-right",
      render: (p) => (
        <div className="flex justify-end">
          <Link href={`/peminjaman/${p.id}`} className={varianTombol({ ukuran: "sm" })}>
            <Eye className="h-4 w-4" /> Tinjau
          </Link>
        </div>
      ),
    },
  ];

  const kolomRiwayat: Kolom<KeputusanTerbaruDto>[] = [
    { kunci: "waktu", judul: "Waktu", render: (k) => formatWaktu(k.waktu) },
    {
      kunci: "aset",
      judul: "Aset",
      render: (k) => (
        <Link href={`/peminjaman/${k.idPeminjaman}`} className="text-primary hover:underline">
          {k.kodeAset} · {k.namaAset}
        </Link>
      ),
    },
    { kunci: "peminjam", judul: "Peminjam", render: (k) => k.namaPeminjam },
    { kunci: "keputusan", judul: "Keputusan", render: (k) => <StatusBadge status={k.keputusan} /> },
    { kunci: "pemutus", judul: "Oleh", render: (k) => k.pemutus },
    { kunci: "komentar", judul: "Komentar", render: (k) => (k.komentar ? <span className="line-clamp-2 max-w-sm">{k.komentar}</span> : <span className="text-neutral">-</span>) },
    {
      kunci: "aksi",
      judul: "Aksi",
      kelas: "w-16 text-right",
      render: (k) => (
        <div className="flex justify-end">
          <TombolHapus
            ikonSaja
            aksi={hapusRiwayatKeputusanAksi.bind(null, k.id)}
            judul={`Hapus riwayat ${k.kodeAset}?`}
            deskripsi="Keputusan ini dihapus dari daftar Keputusan terbaru. Catatannya tetap tersimpan permanen di detail peminjaman dan audit."
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader judul="Persetujuan" deskripsi="Pengajuan peminjaman aset yang menunggu keputusan Anda." />
      <DataTable
        kolom={kolomMenunggu}
        data={menunggu.data}
        kunciBaris={(p) => p.id}
        kosong={<EmptyState judul="Tidak ada pengajuan yang menunggu" deskripsi="Pengajuan baru dari Admin akan muncul di sini." />}
      />
      <section className="mt-8">
        <h2 className="mb-3 text-base font-bold">Keputusan terbaru</h2>
        <DataTable kolom={kolomRiwayat} data={terbaru} kunciBaris={(k) => k.id} kosong={<EmptyState judul="Belum ada keputusan" />} />
      </section>
    </>
  );
}
