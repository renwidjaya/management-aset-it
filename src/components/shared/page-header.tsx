// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { ReactNode } from "react";
import { AturLabelJalur } from "@/components/layouts/atur-label-jalur";

interface PageHeaderProps {
  judul: string;
  deskripsi?: string;
  /** Tombol aksi di sisi kanan (mis. "Tambah Aset"). */
  aksi?: ReactNode;
  /** Nama halaman detail untuk breadcrumb header (mis. kode aset), menggantikan ID di URL. */
  labelJalur?: { href: string; label: string };
}

export function PageHeader({ judul, deskripsi, aksi, labelJalur }: PageHeaderProps) {
  return (
    <div className="animate-masuk mb-6 flex flex-wrap items-start justify-between gap-3">
      {labelJalur ? <AturLabelJalur href={labelJalur.href} label={labelJalur.label} /> : null}
      <div>
        <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{judul}</h1>
        {deskripsi ? <p className="mt-1 text-sm text-neutral">{deskripsi}</p> : null}
      </div>
      {aksi ? <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto [&>button.text-danger]:border [&>button.text-danger]:border-danger/40 max-sm:[&>a]:flex-1 max-sm:[&>a]:basis-[calc(50%-0.25rem)] max-sm:[&>a]:whitespace-nowrap max-sm:[&>button]:flex-1 max-sm:[&>button]:basis-[calc(50%-0.25rem)] max-sm:[&>button]:whitespace-nowrap">
          {aksi}
        </div> : null}
    </div>
  );
}
