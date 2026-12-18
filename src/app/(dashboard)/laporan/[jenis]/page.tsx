// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { ArrowLeft, Download } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormField } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { Button, varianTombol } from "@/components/ui/button";
import { InputTanggal } from "@/components/ui/input-tanggal";
import { Input, Select } from "@/components/ui/input";
import { TombolCetak } from "@/features/laporan/components/tombol-cetak";
import { bacaFilterLaporan, filterKeQuery } from "@/features/laporan/query";
import { adalahJenisLaporan, META_LAPORAN } from "@/features/laporan/types";
import { cn } from "@/lib/utils/cn";
import { sekarangWib, formatWaktu } from "@/lib/utils/format";
import type { ParamUrl } from "@/lib/utils/pagination";
import { wajibIzinHalaman, bolehkah } from "@/server/permissions";
import { bangunLaporan } from "@/server/services/laporan.service";
import { opsiKategori } from "@/server/services/kategori.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Laporan" };

export default async function HalamanJenisLaporan({ params, searchParams }: { params: Promise<{ jenis: string }>; searchParams: Promise<ParamUrl> }) {
  const sesi = await wajibIzinHalaman("laporan.lihat");
  const { jenis } = await params;
  if (!adalahJenisLaporan(jenis)) notFound();
  const meta = META_LAPORAN[jenis];
  const filter = bacaFilterLaporan(jenis, await searchParams);
  const query = filterKeQuery(filter);
  const [laporan, kategori] = await Promise.all([bangunLaporan(jenis, filter), meta.kategori ? opsiKategori() : Promise.resolve([])]);
  const bolehCetak = bolehkah(sesi.peran, "laporan.cetak");

  return (
    <>
      <div className="tanpa-cetak">
        <PageHeader
          judul={meta.judul}
          deskripsi={meta.deskripsi}
          aksi={
            <>
              <Link href="/laporan" className={varianTombol({ varian: "garis" })}>
                <ArrowLeft className="h-4 w-4" /> Semua laporan
              </Link>
              {bolehCetak ? (
                <>
                  <TombolCetak jenis={jenis} query={query} />
                  <a href={`/api/v1/laporan/${jenis}/pdf${query ? `?${query}` : ""}`} className={varianTombol()}>
                    <Download className="h-4 w-4" /> Unduh PDF
                  </a>
                </>
              ) : null}
            </>
          }
        />

        <form method="get" className="mb-6 grid grid-cols-2 items-end gap-3 rounded-2xl border border-border bg-card p-4 lg:grid-cols-4">
          <div className="col-span-2 sm:col-span-1">
          <FormField label="Kata kunci" htmlFor="q">
            <Input id="q" name="q" defaultValue={filter.q ?? ""} maxLength={100} autoComplete="off" />
          </FormField>
          </div>
          {meta.tanggal ? (
            <>
              <FormField label={`${meta.tanggal}: dari`} htmlFor="dari">
                <InputTanggal id="dari" name="dari" defaultValue={filter.dari ?? ""} />
              </FormField>
              <FormField label={`${meta.tanggal}: sampai`} htmlFor="sampai">
                <InputTanggal id="sampai" name="sampai" defaultValue={filter.sampai ?? ""} />
              </FormField>
            </>
          ) : null}
          {meta.kategori ? (
            <FormField label="Kategori" htmlFor="kategori">
              <Select id="kategori" name="kategori" defaultValue={filter.idKategori ? String(filter.idKategori) : ""}>
                <option value="">Semua kategori</option>
                {kategori.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
              </Select>
            </FormField>
          ) : null}
          {meta.status ? (
            <FormField label={meta.status.label} htmlFor="status">
              <Select id="status" name="status" defaultValue={filter.status ?? ""}>
                <option value="">Semua</option>
                {meta.status.opsi.map((o) => (
                  <option key={o.nilai} value={o.nilai}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </FormField>
          ) : null}
          {meta.kondisi ? (
            <FormField label="Kondisi" htmlFor="kondisi">
              <Select id="kondisi" name="kondisi" defaultValue={filter.kondisi ?? ""}>
                <option value="">Semua</option>
                <option value="layak">Layak</option>
                <option value="tidak_layak">Tidak Layak</option>
              </Select>
            </FormField>
          ) : null}
          <div className="col-span-2 flex items-end gap-2 sm:col-span-1 max-sm:[&>*]:flex-1">
            <Button type="submit">Terapkan</Button>
            <Link href={`/laporan/${jenis}`} className={varianTombol({ varian: "garis" })}>
              Reset
            </Link>
          </div>
        </form>
      </div>

      <article aria-label={laporan.judul} className="rounded-2xl border border-border bg-card p-4 sm:p-5 print:border-0 print:p-0">
        {/* div, bukan <header>: aturan cetak global menyembunyikan semua elemen header (bilah atas aplikasi) */}
        <div className="mb-4">
          <h2 className="text-lg font-semibold">{laporan.judul}</h2>
          <p className="text-sm text-neutral">Filter: {laporan.filterInfo}</p>
          <p className="text-sm text-neutral">
            Dicetak: {formatWaktu(sekarangWib())} WIB oleh {sesi.nama}
          </p>
        </div>
        {laporan.ringkasan.length > 0 ? (
          <dl className="mb-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            {laporan.ringkasan.map((r) => (
              <div key={r.label}>
                <dt className="text-neutral">{r.label}</dt>
                <dd className="font-semibold">{r.nilai}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {laporan.terpotong ? <p className="mb-3 text-sm text-warning-text">Data dipotong pada batas baris laporan. Persempit filter untuk melihat semuanya.</p> : null}
        <p className="mb-2 text-xs text-neutral md:hidden print:hidden">Geser tabel ke samping untuk melihat kolom lainnya.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-sm print:min-w-0">
            <thead>
              <tr className="bg-muted">
                {laporan.kolom.map((k) => (
                  <th key={k.judul} scope="col" className={cn("border border-border px-2 py-1.5 font-semibold max-md:whitespace-nowrap print:whitespace-normal", k.rata === "kanan" ? "text-right" : "text-left")}>
                    {k.judul}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {laporan.baris.length === 0 ? (
                <tr>
                  <td colSpan={laporan.kolom.length} className="border border-border px-2 py-6 text-center text-neutral">
                    Tidak ada data untuk filter ini.
                  </td>
                </tr>
              ) : (
                laporan.baris.map((b, i) => (
                  <tr key={i} className="break-inside-avoid">
                    {b.map((sel, j) => (
                      <td key={j} className={cn("border border-border px-2 py-1.5 align-top", String(sel ?? "").length <= 24 ? "max-md:whitespace-nowrap print:whitespace-normal" : "max-md:min-w-56 print:min-w-0", laporan.kolom[j]?.rata === "kanan" ? "text-right tabular-nums" : "text-left")}>
                        {sel}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </article>
    </>
  );
}
