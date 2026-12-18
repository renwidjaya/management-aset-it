// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { FormAset, type NilaiFormAset } from "@/features/aset/components/form-aset";
import { labelLokasi } from "@/features/lokasi/types";
import { TidakDitemukanError } from "@/lib/utils/errors";
import { bacaId } from "@/lib/utils/pagination";
import { wajibIzinHalaman } from "@/server/permissions";
import { ambilAset } from "@/server/services/aset.service";
import { opsiKategori } from "@/server/services/kategori.service";
import { semuaLokasi } from "@/server/services/lokasi.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ubah Aset" };

export default async function HalamanUbahAset({ params }: { params: Promise<{ id: string }> }) {
  await wajibIzinHalaman("aset.kelola");
  const id = bacaId((await params).id);
  if (!id) notFound();
  const [aset, kategori, lokasi] = await Promise.all([
    ambilAset(id).catch((e: unknown) => {
      if (e instanceof TidakDitemukanError) notFound();
      throw e;
    }),
    opsiKategori(),
    semuaLokasi(),
  ]);

  const nilaiAwal: NilaiFormAset = {
    kodeAset: aset.kode,
    namaAset: aset.nama,
    idKategori: String(aset.idKategori),
    idLokasi: aset.idLokasi ? String(aset.idLokasi) : "",
    merek: aset.merek ?? "",
    model: aset.model ?? "",
    nomorSeri: aset.nomorSeri ?? "",
    spesifikasi: aset.spesifikasi ?? "",
    kondisi: aset.kondisi,
    keteranganKondisi: aset.keteranganKondisi ?? "",
    lokasi: aset.lokasiTeks ?? "",
    penanggungJawab: aset.penanggungJawab ?? "",
    tanggalPembelian: aset.tanggalPembelian ?? "",
    nilaiBeli: aset.nilaiBeli ?? "",
    nilaiJual: aset.nilaiJual ?? "",
    masaAset: aset.masaAset ? String(aset.masaAset) : "",
    statusAset: aset.status === "nonaktif" ? "nonaktif" : "tersedia",
  };

  return (
    <>
      <PageHeader judul="Ubah Aset" labelJalur={{ href: `/aset/${aset.id}`, label: aset.kode }} deskripsi={`${aset.kode} · ${aset.nama}`} />
      <FormAset
        id={aset.id}
        nilaiAwal={nilaiAwal}
        kategori={kategori}
        lokasi={lokasi.map((l) => ({ id: l.id, label: labelLokasi(l) }))}
        statusTerkunci={aset.status === "dipinjam" || aset.status === "pemeliharaan" ? aset.status : null}
      />
    </>
  );
}
