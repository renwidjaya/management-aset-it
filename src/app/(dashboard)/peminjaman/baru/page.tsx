// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { PageHeader } from "@/components/shared/page-header";
import { FormPeminjaman } from "@/features/peminjaman/components/form-peminjaman";
import { wajibIzinHalaman } from "@/server/permissions";
import { daftarAset } from "@/server/services/aset.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Buat Peminjaman" };

export default async function HalamanPeminjamanBaru() {
  await wajibIzinHalaman("peminjaman.kelola");
  const { data } = await daftarAset({ status: "tersedia", kondisi: "layak", limit: 500, offset: 0 });
  return (
    <>
      <PageHeader judul="Buat Peminjaman" deskripsi="Disimpan sebagai Draft; kirim ke Kepala Cabang dari halaman detail." />
      <FormPeminjaman asetTersedia={data.map((a) => ({ id: a.id, label: `${a.kode} · ${a.nama}` }))} />
    </>
  );
}
