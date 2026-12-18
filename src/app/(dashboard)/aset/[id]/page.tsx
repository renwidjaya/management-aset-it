// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { TombolHapus } from "@/components/shared/tombol-hapus";
import { varianTombol } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { KartuKomentar } from "@/features/komentar/components/kartu-komentar";
import { DialogPenugasan } from "@/features/aset/components/dialog-penugasan";
import { RiwayatAset } from "@/features/aset/components/riwayat-aset";
import { labelLokasi } from "@/features/lokasi/types";
import { TidakDitemukanError } from "@/lib/utils/errors";
import { formatMasaAset, formatRupiah, formatTanggal, formatWaktu } from "@/lib/utils/format";
import { bacaId } from "@/lib/utils/pagination";
import { hapusAsetAksi } from "@/server/actions/aset.actions";
import { bolehkah, wajibIzinHalaman } from "@/server/permissions";
import { ambilAset, daftarRiwayatAset } from "@/server/services/aset.service";
import { daftarKomentarAset } from "@/server/services/komentar.service";
import { daftarPemeliharaan } from "@/server/services/pemeliharaan.service";
import { daftarPeminjaman } from "@/server/services/peminjaman.service";
import { opsiKategori } from "@/server/services/kategori.service";
import { semuaLokasi } from "@/server/services/lokasi.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Detail Aset" };

function Baris({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm text-neutral">{label}</dt>
      <dd className="min-w-0 break-words text-sm font-medium max-lg:[&_a]:inline-block max-lg:[&_a]:py-1.5 sm:col-span-2 sm:font-normal">{children || <span className="text-neutral">-</span>}</dd>
    </div>
  );
}

export default async function HalamanDetailAset({ params }: { params: Promise<{ id: string }> }) {
  const sesi = await wajibIzinHalaman("aset.lihat");
  const id = bacaId((await params).id);
  if (!id) notFound();

  const aset = await ambilAset(id).catch((e: unknown) => {
    if (e instanceof TidakDitemukanError) notFound();
    throw e;
  });
  const bolehLihatRiwayat = bolehkah(sesi.peran, "riwayat.lihat");
  const bolehKelola = bolehkah(sesi.peran, "aset.kelola");
  const bolehTugaskan = bolehkah(sesi.peran, "penugasan.kelola") && aset.status !== "nonaktif";
  const [komentar, riwayat, pinjam, pelihara, kategori, lokasi] = await Promise.all([
    daftarKomentarAset(id),
    bolehLihatRiwayat ? daftarRiwayatAset(id, 50) : Promise.resolve([]),
    bolehkah(sesi.peran, "peminjaman.lihat") ? daftarPeminjaman({ idAset: id, limit: 5, offset: 0 }) : Promise.resolve({ data: [], total: 0 }),
    bolehkah(sesi.peran, "pemeliharaan.lihat") ? daftarPemeliharaan({ idAset: id, limit: 5, offset: 0 }) : Promise.resolve({ data: [], total: 0 }),
    opsiKategori(),
    semuaLokasi(),
  ]);

  return (
    <>
      <PageHeader
        judul={aset.nama}
        labelJalur={{ href: `/aset/${aset.id}`, label: aset.kode }}
        deskripsi={`${aset.kode} · ${aset.kategori}`}
        aksi={
          <>
            <Link href="/aset" className={varianTombol({ varian: "garis" })}>
              <ArrowLeft className="h-4 w-4" /> Kembali
            </Link>
            {bolehTugaskan ? <DialogPenugasan idAset={aset.id} penanggungJawab={aset.penanggungJawab} /> : null}
            {bolehKelola ? (
              <>
                <Link href={`/aset/${aset.id}/ubah`} className={varianTombol()}>
                  <Pencil className="h-4 w-4" /> Ubah
                </Link>
                <TombolHapus
                  aksi={hapusAsetAksi.bind(null, aset.id)}
                  judul={`Hapus aset ${aset.kode}?`}
                  deskripsi="Aset disembunyikan dari daftar. Riwayat perubahannya tetap tersimpan."
                  tujuanSetelah="/aset"
                />
              </>
            ) : null}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Informasi umum</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-border">
              <Baris label="Kode aset">{aset.kode}</Baris>
              <Baris label="Nama aset">{aset.nama}</Baris>
              <Baris label="Kategori">{aset.kategori}</Baris>
              <Baris label="Merek">{aset.merek}</Baris>
              <Baris label="Model">{aset.model}</Baris>
              <Baris label="Nomor seri">{aset.nomorSeri}</Baris>
              <Baris label="Spesifikasi">
                {aset.spesifikasi ? <span className="whitespace-pre-line">{aset.spesifikasi}</span> : null}
              </Baris>
            </dl>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Kondisi dan status</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border">
                <Baris label="Kondisi fisik">
                  <StatusBadge status={aset.kondisi} />
                </Baris>
                {aset.kondisi === "tidak_layak" ? <Baris label="Keterangan kondisi">{aset.keteranganKondisi}</Baris> : null}
                <Baris label="Status operasional">
                  <StatusBadge status={aset.status} />
                </Baris>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Lokasi dan penanggung jawab</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border">
                <Baris label="Keterangan lokasi">{aset.lokasiTeks}</Baris>
                <Baris label="Lokasi (master)">{aset.lokasiMaster}</Baris>
                <Baris label="Penanggung jawab">{aset.penanggungJawab}</Baris>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Nilai dan masa pakai</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border">
                <Baris label="Tanggal pembelian">{aset.tanggalPembelian ? formatTanggal(aset.tanggalPembelian) : null}</Baris>
                <Baris label="Nilai beli">{aset.nilaiBeli !== null ? formatRupiah(aset.nilaiBeli) : null}</Baris>
                <Baris label="Estimasi nilai jual">{aset.nilaiJual !== null ? formatRupiah(aset.nilaiJual) : null}</Baris>
                <Baris label="Masa aset">{aset.masaAset ? formatMasaAset(aset.masaAset) : null}</Baris>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pencatatan</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border">
                <Baris label="Dicatat oleh">{aset.pencatat}</Baris>
                <Baris label="Tanggal input">{formatTanggal(aset.tanggalInput)}</Baris>
                <Baris label="Terakhir diubah">{formatWaktu(aset.diubah)}</Baris>
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>

      {pinjam.data.length > 0 || pelihara.data.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {pinjam.data.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Peminjaman terakhir</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ul className="divide-y divide-border text-sm">
                  {pinjam.data.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <Link href={`/peminjaman/${m.id}`} className="-my-3 min-w-0 py-3 text-primary hover:underline">
                        {m.namaPeminjam} · {formatTanggal(m.tanggalPinjam)}
                      </Link>
                      <StatusBadge status={m.status} />
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
          {pelihara.data.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Pemeliharaan terakhir</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ul className="divide-y divide-border text-sm">
                  {pelihara.data.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <Link href={`/pemeliharaan/${m.id}`} className="-my-3 line-clamp-1 min-w-0 py-3 text-primary hover:underline">
                        {formatTanggal(m.tanggalLaporan)} · {m.deskripsi}
                      </Link>
                      <StatusBadge status={m.status} />
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>
      ) : null}

      <div className="mt-6">
        <KartuKomentar komentar={komentar} target="aset" id={aset.id} bolehTulis={bolehkah(sesi.peran, "komentar.tulis")} />
      </div>

      {bolehLihatRiwayat ? (
        <div className="mt-6">
          <RiwayatAset
            riwayat={riwayat}
            namaKategori={Object.fromEntries(kategori.map((k) => [k.id, k.nama]))}
            namaLokasi={Object.fromEntries(lokasi.map((l) => [l.id, labelLokasi(l)]))}
          />
        </div>
      ) : null}
    </>
  );
}
