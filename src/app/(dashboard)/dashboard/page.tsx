// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  FileText,
  Package,
  PackagePlus,
  Tags,
  Wrench,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { BarList } from "@/components/shared/bar-list";
import { DonatInteraktif } from "@/components/shared/donat-interaktif";
import { PageHeader } from "@/components/shared/page-header";
import { SegarkanOtomatis } from "@/components/shared/segarkan-otomatis";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AktivitasTerbaru } from "@/features/dashboard/components/aktivitas-terbaru";
import { bolehkah, wajibIzinHalaman, type Izin } from "@/server/permissions";
import { ambilDashboard } from "@/server/services/dashboard.service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

interface AksiCepat {
  href: string;
  label: string;
  teks: string;
  ikon: LucideIcon;
  izin: Izin;
}

const AKSI: AksiCepat[] = [
  { href: "/persetujuan", label: "Tinjau persetujuan", teks: "Putuskan pengajuan yang menunggu", ikon: ClipboardCheck, izin: "persetujuan.lihat" },
  { href: "/aset/baru", label: "Tambah aset", teks: "Catat perangkat baru", ikon: PackagePlus, izin: "aset.kelola" },
  { href: "/peminjaman/baru", label: "Ajukan peminjaman", teks: "Buat pengajuan pinjam aset", ikon: ArrowLeftRight, izin: "peminjaman.kelola" },
  { href: "/pemeliharaan/baru", label: "Lapor kerusakan", teks: "Catat perbaikan aset", ikon: FilePlus2, izin: "pemeliharaan.kelola" },
  { href: "/laporan", label: "Cetak laporan", teks: "Inventaris, peminjaman, dan lainnya", ikon: FileText, izin: "laporan.lihat" },
];

export default async function HalamanDashboard() {
  // Wajib di SETIAP page: layout dan page dirender paralel, jadi pemeriksaan di layout saja tidak cukup.
  const sesi = await wajibIzinHalaman("dashboard.lihat");
  const { ringkasan: r, perKategori, aktivitas } = await ambilDashboard();
  const bolehPersetujuan = bolehkah(sesi.peran, "persetujuan.lihat");
  const aksi = AKSI.filter((a) => bolehkah(sesi.peran, a.izin));

  return (
    <>
      <PageHeader judul={`Halo, ${sesi.nama}!`} deskripsi="Ini kabar terbaru dari aset IT cabang Anda hari ini. Klik kartu atau grafik untuk melihat rinciannya." aksi={<SegarkanOtomatis />} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard urut={0} href="/aset" judul="Total aset" nilai={r.totalAset} keterangan={`${r.tersedia} tersedia`} ikon={<Package className="h-5 w-5" />} />
        <StatCard urut={1} href={bolehkah(sesi.peran, "kategori.kelola") ? "/kategori-aset" : "/aset"} judul="Total kategori" nilai={r.totalKategori} ikon={<Tags className="h-5 w-5" />} nada="netral" />
        <StatCard urut={2} href="/aset?kondisi=layak" judul="Aset layak" nilai={r.layak} ikon={<CheckCircle2 className="h-5 w-5" />} nada="sukses" />
        <StatCard urut={3} href="/aset?kondisi=tidak_layak" judul="Aset tidak layak" nilai={r.tidakLayak} ikon={<XCircle className="h-5 w-5" />} nada="bahaya" />
        <StatCard
          urut={4}
          href="/aset?status=dipinjam"
          judul="Aset dipinjam"
          nilai={r.dipinjam}
          keterangan={r.terlambat > 0 ? `${r.terlambat} melewati tanggal kembali` : "Tidak ada keterlambatan"}
          ikon={<ArrowLeftRight className="h-5 w-5" />}
        />
        <StatCard urut={5} href="/pemeliharaan" judul="Dalam pemeliharaan" nilai={r.pemeliharaan} keterangan={`${r.pemeliharaanAktif} laporan aktif`} ikon={<Wrench className="h-5 w-5" />} nada="peringatan" />
        <StatCard
          urut={6}
          href={bolehPersetujuan ? "/persetujuan" : "/peminjaman?status=PENDING"}
          judul="Persetujuan menunggu"
          nilai={r.menunggu}
          keterangan={bolehPersetujuan && r.menunggu > 0 ? "Perlu keputusan Anda" : undefined}
          ikon={<ClipboardCheck className="h-5 w-5" />}
          nada="peringatan"
        />
        <StatCard urut={7} href="/peminjaman?status=APPROVED" judul="Peminjaman terlambat" nilai={r.terlambat} ikon={<AlertTriangle className="h-5 w-5" />} nada={r.terlambat > 0 ? "bahaya" : "netral"} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
        <Card className="urut" style={{ "--urut": 8 } as React.CSSProperties}>
          <CardHeader>
            <CardTitle>Status operasional</CardTitle>
          </CardHeader>
          <CardContent>
            <DonatInteraktif
              judulTengah="Total"
              data={[
                { label: "Tersedia", nilai: r.tersedia, warna: "var(--success)", href: "/aset?status=tersedia" },
                { label: "Dipinjam", nilai: r.dipinjam, warna: "var(--primary)", href: "/aset?status=dipinjam" },
                { label: "Pemeliharaan", nilai: r.pemeliharaan, warna: "var(--warning)", href: "/aset?status=pemeliharaan" },
                { label: "Nonaktif", nilai: r.nonaktif, warna: "var(--neutral)", href: "/aset?status=nonaktif" },
              ]}
            />
          </CardContent>
        </Card>

        <Card className="urut" style={{ "--urut": 9 } as React.CSSProperties}>
          <CardHeader>
            <CardTitle>Kondisi aset</CardTitle>
          </CardHeader>
          <CardContent>
            <DonatInteraktif
              judulTengah="Kondisi"
              data={[
                { label: "Layak", nilai: r.layak, warna: "var(--success)", href: "/aset?kondisi=layak" },
                { label: "Tidak layak", nilai: r.tidakLayak, warna: "var(--danger)", href: "/aset?kondisi=tidak_layak" },
              ]}
            />
          </CardContent>
        </Card>

        <Card className="urut" style={{ "--urut": 10 } as React.CSSProperties}>
          <CardHeader>
            <CardTitle>Aksi cepat</CardTitle>
          </CardHeader>
          <ul className="space-y-1 p-3">
            {aksi.map(({ href, label, teks, ikon: Ikon }) => (
              <li key={href}>
                <Link href={href} className="group flex items-center gap-3 rounded-xl p-2.5 transition-all hover:translate-x-1 hover:bg-muted">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary transition-transform group-hover:scale-110 group-hover:-rotate-6">
                    <Ikon className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold">{label}</span>
                    <span className="block truncate text-xs text-neutral">{teks}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="urut" style={{ "--urut": 11 } as React.CSSProperties}>
          <CardHeader>
            <CardTitle>Aset per kategori</CardTitle>
          </CardHeader>
          <CardContent>
            <BarList data={perKategori.map((k) => ({ label: k.nama, nilai: k.jumlah, href: `/aset?kategori=${k.id}` }))} kosong="Belum ada kategori." />
          </CardContent>
        </Card>

        <Card className="urut" style={{ "--urut": 12 } as React.CSSProperties}>
          <CardHeader>
            <CardTitle>Aktivitas terbaru</CardTitle>
          </CardHeader>
          {aktivitas.length === 0 ? <CardContent className="text-sm text-neutral">Belum ada aktivitas.</CardContent> : <AktivitasTerbaru data={aktivitas} />}
        </Card>
      </div>
    </>
  );
}
