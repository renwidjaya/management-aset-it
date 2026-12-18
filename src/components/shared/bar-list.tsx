// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export interface ItemBar {
  label: string;
  nilai: number;
  /** Kelas warna latar batang, mis. "bg-primary". */
  warna?: string;
  /** Bila diisi, baris menjadi tautan (mis. ke daftar terfilter). */
  href?: string;
}

/**
 * Diagram batang horizontal tanpa pustaka grafik. Nilai selalu tertulis sebagai teks
 * sehingga tetap terbaca oleh pembaca layar dan saat dicetak.
 */
export function BarList({ data, kosong = "Belum ada data." }: { data: ItemBar[]; kosong?: string }) {
  const maks = Math.max(1, ...data.map((d) => d.nilai));
  if (data.length === 0) return <p className="text-sm text-neutral">{kosong}</p>;
  const total = data.reduce((j, d) => j + d.nilai, 0);
  return (
    <ul className="space-y-1">
      {data.map((d, i) => {
        const isi = (
          <>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate">{d.label}</span>
              <span className="flex items-baseline gap-2">
                <span className="text-xs text-neutral opacity-0 transition-opacity group-hover:opacity-100" aria-hidden>
                  {total ? Math.round((d.nilai / total) * 100) : 0}%
                </span>
                <span className="font-bold tabular-nums">{d.nilai}</span>
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="h-full" style={{ width: `${(d.nilai / maks) * 100}%` }}>
                <div className={cn("animate-isi-bar h-full rounded-full transition-[filter] group-hover:brightness-110", d.warna ?? "bg-primary")} style={{ animationDelay: `${i * 80}ms` }} />
              </div>
            </div>
          </>
        );
        const kelas = "group -mx-2 block rounded-xl px-2 py-1.5 transition-colors";
        return (
          <li key={d.label}>
            {d.href ? (
              <Link href={d.href} className={cn(kelas, "hover:bg-muted/70")}>
                {isi}
              </Link>
            ) : (
              <div className={kelas}>{isi}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
