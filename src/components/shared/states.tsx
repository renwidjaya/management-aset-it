// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { AlertTriangle, Loader2 } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({ judul = "Belum ada data", deskripsi, aksi }: { judul?: string; deskripsi?: string; aksi?: ReactNode }) {
  return (
    <div className="animate-masuk flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <svg viewBox="0 0 96 80" className="h-20 w-24 animate-melayang" fill="none" aria-hidden>
        <ellipse cx="48" cy="72" rx="26" ry="4" className="fill-muted" />
        <path d="M48 14 74 28 48 42 22 28Z" className="fill-primary/25" />
        <path d="M22 31 46 45V66L22 52Z" className="fill-primary/40" />
        <path d="M74 31 50 45V66L74 52Z" className="fill-primary/15" />
        <circle cx="76" cy="14" r="5" className="fill-warning" />
      </svg>
      <p className="font-bold">{judul}</p>
      {deskripsi ? <p className="max-w-sm text-sm text-neutral">{deskripsi}</p> : null}
      {aksi ? <div className="mt-2">{aksi}</div> : null}
    </div>
  );
}

export function LoadingState({ pesan = "Memuat data..." }: { pesan?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 px-6 py-12 text-sm text-neutral">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      {pesan}
    </div>
  );
}

export function ErrorState({
  judul = "Terjadi kesalahan",
  deskripsi = "Data tidak dapat ditampilkan. Coba muat ulang halaman.",
  aksi,
}: {
  judul?: string;
  deskripsi?: string;
  aksi?: ReactNode;
}) {
  return (
    <div role="alert" className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <AlertTriangle className="h-10 w-10 text-danger" aria-hidden />
      <p className="font-medium">{judul}</p>
      <p className="max-w-sm text-sm text-neutral">{deskripsi}</p>
      {aksi ? <div className="mt-2">{aksi}</div> : null}
    </div>
  );
}
