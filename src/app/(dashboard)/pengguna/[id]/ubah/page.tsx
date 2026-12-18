// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { FormPengguna } from "@/features/pengguna/components/form-pengguna";
import { TidakDitemukanError } from "@/lib/utils/errors";
import { bacaId } from "@/lib/utils/pagination";
import { wajibIzinHalaman } from "@/server/permissions";
import { ambilPengguna } from "@/server/services/pengguna.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ubah Pengguna" };

export default async function HalamanUbahPengguna({ params }: { params: Promise<{ id: string }> }) {
  const sesi = await wajibIzinHalaman("pengguna.kelola");
  const id = bacaId((await params).id);
  if (!id) notFound();
  const pengguna = await ambilPengguna(id).catch((e: unknown) => {
    if (e instanceof TidakDitemukanError) notFound();
    throw e;
  });

  return (
    <>
      <PageHeader judul="Ubah Pengguna" labelJalur={{ href: `/pengguna/${pengguna.id}`, label: `@${pengguna.username}` }} deskripsi={`@${pengguna.username}`} />
      <FormPengguna
        id={pengguna.id}
        akunSendiri={pengguna.id === sesi.id}
        nilaiAwal={{ nama: pengguna.nama, username: pengguna.username, peran: pengguna.peran, aktif: pengguna.aktif }}
      />
    </>
  );
}
