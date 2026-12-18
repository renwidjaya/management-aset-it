// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { FileText } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { JENIS_LAPORAN, META_LAPORAN } from "@/features/laporan/types";
import { wajibIzinHalaman } from "@/server/permissions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Laporan" };

export default async function HalamanLaporan() {
  await wajibIzinHalaman("laporan.lihat");
  return (
    <>
      <PageHeader judul="Laporan" deskripsi="Pilih jenis laporan, atur filter, lalu cetak atau unduh sebagai PDF." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {JENIS_LAPORAN.map((j) => (
          <Link key={j} href={`/laporan/${j}`} className="group focus-visible:outline-2 focus-visible:outline-primary">
            <Card className="flex h-full items-start gap-4 p-5 transition-colors group-hover:border-primary">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold">{META_LAPORAN[j].judul}</p>
                <p className="mt-1 text-sm text-neutral">{META_LAPORAN[j].deskripsi}</p>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
