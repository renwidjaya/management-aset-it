// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { ReactNode } from "react";

interface PageHeaderProps {
  judul: string;
  deskripsi?: string;
  /** Tombol aksi di sisi kanan (mis. "Tambah Aset"). */
  aksi?: ReactNode;
}

export function PageHeader({ judul, deskripsi, aksi }: PageHeaderProps) {
  return (
    <div className="animate-masuk mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{judul}</h1>
        {deskripsi ? <p className="mt-1 text-sm text-neutral">{deskripsi}</p> : null}
      </div>
      {aksi ? <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{aksi}</div> : null}
    </div>
  );
}
