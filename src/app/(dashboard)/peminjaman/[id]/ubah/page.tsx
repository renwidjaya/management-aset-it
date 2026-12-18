// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { FormPeminjaman } from "@/features/peminjaman/components/form-peminjaman";
import { STATUS_BISA_DIUBAH } from "@/features/peminjaman/types";
import { TidakDitemukanError } from "@/lib/utils/errors";
import { bacaId } from "@/lib/utils/pagination";
import { wajibIzinHalaman } from "@/server/permissions";
import { ambilPeminjaman } from "@/server/services/peminjaman.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ubah Peminjaman" };

export default async function HalamanUbahPeminjaman({ params }: { params: Promise<{ id: string }> }) {
  await wajibIzinHalaman("peminjaman.kelola");
  const id = bacaId((await params).id);
  if (!id) notFound();
  const p = await ambilPeminjaman(id).catch((e: unknown) => {
    if (e instanceof TidakDitemukanError) notFound();
    throw e;
  });
  if (!STATUS_BISA_DIUBAH.includes(p.status)) redirect(`/peminjaman/${id}`);
  return (
    <>
      <PageHeader judul="Ubah Peminjaman" labelJalur={{ href: `/peminjaman/${p.id}`, label: p.kodeAset }} />
      <FormPeminjaman
        id={p.id}
        labelAset={`${p.kodeAset} · ${p.namaAset}`}
        nilaiAwal={{
          idAset: String(p.idAset),
          namaPeminjam: p.namaPeminjam,
          tujuan: p.tujuan,
          tanggalPinjam: p.tanggalPinjam,
          tanggalRencanaKembali: p.tanggalRencanaKembali,
        }}
      />
    </>
  );
}
