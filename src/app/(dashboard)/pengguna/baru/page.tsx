// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { PageHeader } from "@/components/shared/page-header";
import { FormPengguna } from "@/features/pengguna/components/form-pengguna";
import { wajibIzinHalaman } from "@/server/permissions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tambah Pengguna" };

export default async function HalamanPenggunaBaru() {
  await wajibIzinHalaman("pengguna.kelola");
  return (
    <>
      <PageHeader judul="Tambah Pengguna" />
      <FormPengguna />
    </>
  );
}
