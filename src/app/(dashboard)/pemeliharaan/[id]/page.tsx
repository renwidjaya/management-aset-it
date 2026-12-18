// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { ArrowLeft, Play } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { TombolKonfirmasi } from "@/components/shared/tombol-konfirmasi";
import { varianTombol } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DialogSelesai } from "@/features/pemeliharaan/components/dialog-selesai";
import { STATUS_AKTIF_PEMELIHARAAN } from "@/features/pemeliharaan/types";
import { TidakDitemukanError } from "@/lib/utils/errors";
import { formatRupiah, formatTanggal, formatWaktu, hariIni } from "@/lib/utils/format";
import { bacaId } from "@/lib/utils/pagination";
import { batalkanPemeliharaanAksi, prosesPemeliharaanAksi } from "@/server/actions/pemeliharaan.actions";
import { bolehkah, wajibIzinHalaman } from "@/server/permissions";
import { ambilPemeliharaan } from "@/server/services/pemeliharaan.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Detail Pemeliharaan" };

function Baris({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm text-neutral">{label}</dt>
      <dd className="min-w-0 break-words text-sm font-medium max-lg:[&_a]:inline-block max-lg:[&_a]:py-1.5 sm:col-span-2 sm:font-normal">{children || <span className="text-neutral">-</span>}</dd>
    </div>
  );
}

export default async function HalamanDetailPemeliharaan({ params }: { params: Promise<{ id: string }> }) {
  const sesi = await wajibIzinHalaman("pemeliharaan.lihat");
  const id = bacaId((await params).id);
  if (!id) notFound();
  const p = await ambilPemeliharaan(id).catch((e: unknown) => {
    if (e instanceof TidakDitemukanError) notFound();
    throw e;
  });
  const aktif = STATUS_AKTIF_PEMELIHARAAN.includes(p.status);
  const bolehKelola = bolehkah(sesi.peran, "pemeliharaan.kelola") && aktif;

  return (
    <>
      <PageHeader
        judul={`Pemeliharaan ${p.kodeAset}`}
        labelJalur={{ href: `/pemeliharaan/${p.id}`, label: p.kodeAset }}
        deskripsi={p.namaAset}
        aksi={
          <>
            <Link href="/pemeliharaan" className={varianTombol({ varian: "garis" })}>
              <ArrowLeft className="h-4 w-4" /> Kembali
            </Link>
            {bolehKelola && p.status === "dilaporkan" ? (
              <TombolKonfirmasi
                varian="garis"
                ikon={<Play className="h-4 w-4" />}
                label="Mulai Proses"
                judul="Mulai proses pemeliharaan?"
                aksi={prosesPemeliharaanAksi.bind(null, p.id)}
              />
            ) : null}
            {bolehKelola ? <DialogSelesai idPemeliharaan={p.id} hariIni={hariIni()} /> : null}
            {bolehKelola ? (
              <TombolKonfirmasi
                bahaya
                label="Batalkan"
                judul="Batalkan pemeliharaan?"
                deskripsi="Aset akan kembali berstatus Tersedia."
                teksKonfirmasi="Ya, batalkan"
                aksi={batalkanPemeliharaanAksi.bind(null, p.id)}
              />
            ) : null}
          </>
        }
      />
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Rincian</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="divide-y divide-border">
            <Baris label="Status">
              <StatusBadge status={p.status} />
            </Baris>
            <Baris label="Aset">
              <Link href={`/aset/${p.idAset}`} className="text-primary hover:underline">
                {p.kodeAset} · {p.namaAset}
              </Link>
            </Baris>
            <Baris label="Deskripsi masalah">
              <span className="whitespace-pre-line">{p.deskripsi}</span>
            </Baris>
            <Baris label="Dilaporkan oleh">{p.pelapor}</Baris>
            <Baris label="Tanggal laporan">{formatTanggal(p.tanggalLaporan)}</Baris>
            <Baris label="Tanggal selesai">{p.tanggalSelesai ? formatTanggal(p.tanggalSelesai) : null}</Baris>
            <Baris label="Biaya">{p.biaya !== null ? formatRupiah(p.biaya) : null}</Baris>
            <Baris label="Terakhir diubah">{formatWaktu(p.diubah)}</Baris>
          </dl>
        </CardContent>
      </Card>
    </>
  );
}
