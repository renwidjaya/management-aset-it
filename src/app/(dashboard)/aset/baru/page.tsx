// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { PageHeader } from "@/components/shared/page-header";
import { FormAset } from "@/features/aset/components/form-aset";
import { labelLokasi } from "@/features/lokasi/types";
import { wajibIzinHalaman } from "@/server/permissions";
import { opsiKategori } from "@/server/services/kategori.service";
import { semuaLokasi } from "@/server/services/lokasi.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tambah Aset" };

export default async function HalamanAsetBaru() {
  await wajibIzinHalaman("aset.kelola");
  const [kategori, lokasi] = await Promise.all([opsiKategori(), semuaLokasi()]);
  return (
    <>
      <PageHeader judul="Tambah Aset" />
      <FormAset kategori={kategori} lokasi={lokasi.map((l) => ({ id: l.id, label: labelLokasi(l) }))} />
    </>
  );
}
