// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { ArrowLeft, Pencil, Send } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { TombolKonfirmasi } from "@/components/shared/tombol-konfirmasi";
import { Badge } from "@/components/ui/badge";
import { varianTombol } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { KartuKomentar } from "@/features/komentar/components/kartu-komentar";
import { PanelKeputusan } from "@/features/persetujuan/components/panel-keputusan";
import { DialogPengembalian } from "@/features/peminjaman/components/dialog-pengembalian";
import { STATUS_BISA_DIBATALKAN, STATUS_BISA_DIUBAH, terlambat } from "@/features/peminjaman/types";
import { TidakDitemukanError } from "@/lib/utils/errors";
import { formatTanggal, formatWaktu, hariIni } from "@/lib/utils/format";
import { bacaId } from "@/lib/utils/pagination";
import { batalkanPeminjamanAksi, kirimPeminjamanAksi } from "@/server/actions/peminjaman.actions";
import { bolehkah, wajibIzinHalaman } from "@/server/permissions";
import { daftarKomentarPeminjaman } from "@/server/services/komentar.service";
import { ambilPeminjaman } from "@/server/services/peminjaman.service";
import { daftarPersetujuan } from "@/server/services/persetujuan.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Detail Peminjaman" };

function Baris({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm text-neutral">{label}</dt>
      <dd className="min-w-0 break-words text-sm font-medium max-lg:[&_a]:inline-block max-lg:[&_a]:py-1.5 sm:col-span-2 sm:font-normal">{children || <span className="text-neutral">-</span>}</dd>
    </div>
  );
}

export default async function HalamanDetailPeminjaman({ params }: { params: Promise<{ id: string }> }) {
  const sesi = await wajibIzinHalaman("peminjaman.lihat");
  const id = bacaId((await params).id);
  if (!id) notFound();
  const p = await ambilPeminjaman(id).catch((e: unknown) => {
    if (e instanceof TidakDitemukanError) notFound();
    throw e;
  });
  const bolehKelola = bolehkah(sesi.peran, "peminjaman.kelola");
  const bolehPutuskan = bolehkah(sesi.peran, "persetujuan.putuskan") && p.status === "PENDING";
  const [keputusan, komentar] = await Promise.all([daftarPersetujuan(id), daftarKomentarPeminjaman(id)]);
  const sekarang = hariIni();
  const bisaUbah = STATUS_BISA_DIUBAH.includes(p.status);

  return (
    <>
      <PageHeader
        judul={`Peminjaman ${p.kodeAset}`}
        labelJalur={{ href: `/peminjaman/${p.id}`, label: p.kodeAset }}
        deskripsi={`${p.namaAset} · ${p.namaPeminjam}`}
        aksi={
          <>
            <Link href="/peminjaman" className={varianTombol({ varian: "garis" })}>
              <ArrowLeft className="h-4 w-4" /> Kembali
            </Link>
            {bolehKelola && bisaUbah ? (
              <>
                <Link href={`/peminjaman/${p.id}/ubah`} className={varianTombol({ varian: "garis" })}>
                  <Pencil className="h-4 w-4" /> Ubah
                </Link>
                <TombolKonfirmasi
                  varian="utama"
                  ikon={<Send className="h-4 w-4" />}
                  label="Kirim Pengajuan"
                  judul="Kirim pengajuan ke Kepala Cabang?"
                  deskripsi="Setelah dikirim, pengajuan tidak dapat diubah sampai diputuskan."
                  aksi={kirimPeminjamanAksi.bind(null, p.id)}
                />
              </>
            ) : null}
            {bolehKelola && STATUS_BISA_DIBATALKAN.includes(p.status) ? (
              <TombolKonfirmasi
                bahaya
                label="Batalkan"
                judul="Batalkan peminjaman ini?"
                deskripsi="Peminjaman yang dibatalkan tidak dapat dilanjutkan."
                teksKonfirmasi="Ya, batalkan"
                aksi={batalkanPeminjamanAksi.bind(null, p.id)}
              />
            ) : null}
            {bolehPutuskan ? <PanelKeputusan idPeminjaman={p.id} /> : null}
            {bolehKelola && p.status === "APPROVED" && p.tanggalKembali === null ? <DialogPengembalian idPeminjaman={p.id} hariIni={sekarang} /> : null}
          </>
        }
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Pengajuan</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-border">
              <Baris label="Status">
                <span className="inline-flex flex-wrap items-center gap-2">
                  <StatusBadge status={p.status} />
                  {terlambat(p, sekarang) ? <Badge nada="bahaya">Terlambat</Badge> : null}
                </span>
              </Baris>
              <Baris label="Aset">
                <Link href={`/aset/${p.idAset}`} className="text-primary hover:underline">
                  {p.kodeAset} · {p.namaAset}
                </Link>
              </Baris>
              <Baris label="Peminjam">{p.namaPeminjam}</Baris>
              <Baris label="Tujuan">
                <span className="whitespace-pre-line">{p.tujuan}</span>
              </Baris>
              <Baris label="Diajukan oleh">{p.pengaju}</Baris>
              <Baris label="Dibuat">{formatWaktu(p.dibuat)}</Baris>
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Jadwal dan pengembalian</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-border">
              <Baris label="Tanggal pinjam">{formatTanggal(p.tanggalPinjam)}</Baris>
              <Baris label="Rencana kembali">{formatTanggal(p.tanggalRencanaKembali)}</Baris>
              <Baris label="Tanggal kembali">{p.tanggalKembali ? formatTanggal(p.tanggalKembali) : null}</Baris>
              <Baris label="Kondisi saat kembali">{p.kondisiKembali ? <StatusBadge status={p.kondisiKembali} /> : null}</Baris>
              <Baris label="Keterangan">{p.keteranganKembali}</Baris>
            </dl>
          </CardContent>
        </Card>
      </div>
      {keputusan.length > 0 ? (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Riwayat keputusan</CardTitle>
          </CardHeader>
          <ul className="divide-y divide-border">
            {keputusan.map((k) => (
              <li key={k.id} className="px-5 py-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={k.keputusan} />
                  <span className="font-medium">{k.pemutus}</span>
                  <span className="text-xs text-neutral">{formatWaktu(k.waktu)}</span>
                </div>
                {k.komentar ? <p className="mt-1 whitespace-pre-line">{k.komentar}</p> : null}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <div className="mt-6">
        <KartuKomentar komentar={komentar} target="peminjaman" id={p.id} bolehTulis={bolehkah(sesi.peran, "komentar.tulis")} />
      </div>
    </>
  );
}
