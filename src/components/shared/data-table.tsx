// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/states";
import { cn } from "@/lib/utils/cn";

export interface Kolom<T> {
  kunci: string;
  judul: string;
  render: (baris: T) => ReactNode;
  kelas?: string;
}

interface DataTableProps<T> {
  kolom: Kolom<T>[];
  data: T[];
  kunciBaris: (baris: T) => string | number;
  kosong?: ReactNode;
}

/** Tabel data untuk Server Component. Render sel dilakukan di sisi server. */
export function DataTable<T>({ kolom, data, kunciBaris, kosong }: DataTableProps<T>) {
  // Di ponsel tiap baris menjadi kartu: kolom pertama = judul kartu, kolom "aksi" = tombol di dasar kartu,
  // kolom lain tampil sebagai pasangan "label  nilai". DOM-nya tunggal (tidak digandakan).
  return (
    <Card className="overflow-hidden max-md:border-0 max-md:bg-transparent max-md:shadow-none">
      <div className="md:overflow-x-auto">
        <table className="w-full text-left text-sm max-md:block" role="table">
          <thead className="bg-muted text-xs uppercase tracking-wide text-neutral max-md:hidden">
            <tr>
              {kolom.map((k) => (
                <th key={k.kunci} scope="col" className={cn("px-4 py-3 font-semibold", k.kelas)}>
                  {k.judul}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border max-md:block max-md:space-y-3 max-md:divide-y-0" role="rowgroup">
            {data.map((baris) => (
              <tr
                key={kunciBaris(baris)}
                role="row"
                className="transition-colors hover:bg-muted/60 max-md:block max-md:rounded-2xl max-md:border max-md:border-border max-md:bg-card max-md:px-4 max-md:py-3 max-md:shadow-sm max-md:hover:bg-card"
              >
                {kolom.map((k, i) => {
                  const aksi = k.kunci === "aksi";
                  const judul = i === 0;
                  return (
                    <td
                      key={k.kunci}
                      role="cell"
                      data-label={k.judul}
                      className={cn(
                        "px-4 py-3 align-middle",
                        k.kelas,
                        "max-md:flex max-md:items-start max-md:justify-between max-md:gap-4 max-md:px-0 max-md:py-1.5 max-md:text-right max-md:text-sm",
                        "max-md:before:shrink-0 max-md:before:text-left max-md:before:text-xs max-md:before:font-semibold max-md:before:uppercase max-md:before:tracking-wide max-md:before:text-neutral max-md:before:content-[attr(data-label)]",
                        judul && "max-md:justify-start max-md:pb-2 max-md:text-left max-md:text-base max-md:font-bold max-md:before:hidden",
                        aksi && "max-md:mt-1 max-md:justify-end max-md:border-t max-md:border-border max-md:pt-3 max-md:before:hidden",
                      )}
                    >
                      {k.render(baris)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.length === 0 ? (kosong ?? <EmptyState />) : null}
    </Card>
  );
}
