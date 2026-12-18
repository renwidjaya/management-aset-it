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
    <Card className="overflow-hidden max-xl:border-0 max-xl:bg-transparent max-xl:shadow-none">
      <div className="xl:overflow-x-auto">
        <table className="w-full text-left text-sm max-xl:block" role="table">
          <thead className="bg-muted text-xs uppercase tracking-wide text-neutral max-xl:hidden">
            <tr>
              {kolom.map((k) => (
                <th key={k.kunci} scope="col" className={cn("px-4 py-3 font-semibold", k.kelas)}>
                  {k.judul}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border max-xl:grid max-xl:grid-cols-1 max-xl:gap-3 md:max-xl:grid-cols-2 max-xl:divide-y-0" role="rowgroup">
            {data.map((baris) => (
              <tr
                key={kunciBaris(baris)}
                role="row"
                className="transition-colors hover:bg-muted/60 max-xl:block max-xl:rounded-2xl max-xl:border max-xl:border-border max-xl:bg-card max-xl:px-4 max-xl:py-3 max-xl:shadow-sm max-xl:hover:bg-card"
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
                        "max-xl:flex max-xl:w-full! max-xl:items-start max-xl:justify-between max-xl:gap-4 max-xl:px-0 max-xl:py-1.5 max-xl:text-right max-xl:text-sm",
                        "max-xl:before:shrink-0 max-xl:before:text-left max-xl:before:text-xs max-xl:before:font-semibold max-xl:before:uppercase max-xl:before:tracking-wide max-xl:before:text-neutral max-xl:before:content-[attr(data-label)]",
                        !aksi && "max-xl:[&_a]:inline-block max-xl:[&_a]:py-1.5",
                        judul && "max-xl:justify-start max-xl:pb-2 max-xl:text-left max-xl:text-base max-xl:font-bold max-xl:before:hidden",
                        aksi &&
                          [
                            "max-xl:mt-1 max-xl:justify-end max-xl:border-t max-xl:border-border max-xl:pt-3 max-xl:before:hidden",
                            // Tombol ikon-saja di desktop menampilkan teks (dari atribut title) di ponsel.
                            "max-xl:[&>div]:grid max-xl:[&>div]:w-full max-xl:[&>div]:grid-flow-col max-xl:[&>div]:auto-cols-fr max-xl:[&>div]:gap-2",
                            "max-xl:[&>div>a]:w-full max-xl:[&>div>a]:border max-xl:[&>div>a]:border-border max-xl:[&>div>a]:px-3 max-xl:[&>div>a]:after:content-[attr(title)] max-xl:[&>div>a]:after:text-sm max-xl:[&>div>a]:after:font-semibold",
                            "max-xl:[&>div>button]:w-full max-xl:[&>div>button]:border max-xl:[&>div>button]:border-border max-xl:[&>div>button]:px-3 max-xl:[&>div>button]:after:content-[attr(title)] max-xl:[&>div>button]:after:text-sm max-xl:[&>div>button]:after:font-semibold",
                          ].join(" "),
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
