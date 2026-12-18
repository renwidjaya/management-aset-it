// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { PageHeader } from "@/components/shared/page-header";
import { FormPemeliharaan } from "@/features/pemeliharaan/components/form-pemeliharaan";
import { hariIni } from "@/lib/utils/format";
import { ambilString, bacaId, type ParamUrl } from "@/lib/utils/pagination";
import { wajibIzinHalaman } from "@/server/permissions";
import { daftarAset } from "@/server/services/aset.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Laporkan Pemeliharaan" };

export default async function HalamanPemeliharaanBaru({ searchParams }: { searchParams: Promise<ParamUrl> }) {
  await wajibIzinHalaman("pemeliharaan.kelola");
  const sp = await searchParams;
  const awal = bacaId(ambilString(sp.aset));
  const { data } = await daftarAset({ status: "tersedia", limit: 500, offset: 0 });
  return (
    <>
      <PageHeader judul="Laporkan Pemeliharaan" deskripsi="Aset yang dilaporkan berubah status menjadi Pemeliharaan." />
      <FormPemeliharaan
        hariIni={hariIni()}
        idAsetAwal={awal ? String(awal) : undefined}
        asetTersedia={data.map((a) => ({ id: a.id, label: `${a.kode} · ${a.nama}` }))}
      />
    </>
  );
}
