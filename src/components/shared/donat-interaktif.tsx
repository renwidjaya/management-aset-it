// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils/cn";

export interface IrisDonat {
  label: string;
  nilai: number;
  /** Warna CSS, mis. "var(--success)". */
  warna: string;
  href?: string;
}

const KELILING = 100;
const CELAH = 1.2;

/**
 * Diagram donat interaktif: sorot irisan atau legenda untuk melihat angkanya, klik untuk membuka daftar terkait.
 * Semua angka juga tertulis di legenda sehingga tetap terbaca pembaca layar dan saat dicetak.
 */
export function DonatInteraktif({ data, judulTengah, satuan = "aset" }: { data: IrisDonat[]; judulTengah: string; satuan?: string }) {
  const [aktif, setAktif] = useState<number | null>(null);
  const total = data.reduce((j, d) => j + d.nilai, 0);
  const iris = data.filter((d) => d.nilai > 0);
  let mulai = 0;
  const posisi = new Map<string, { panjang: number; awal: number }>();
  for (const d of iris) {
    const panjang = (d.nilai / total) * KELILING;
    posisi.set(d.label, { panjang, awal: mulai });
    mulai += panjang;
  }
  const dipilih = aktif !== null ? data[aktif] : null;

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90" role="img" aria-label={`${judulTengah}: ${data.map((d) => `${d.label} ${d.nilai}`).join(", ")}`}>
          <circle cx="18" cy="18" r="15.9155" fill="none" stroke="var(--muted)" strokeWidth="4" />
          {total > 0
            ? data.map((d, i) => {
                const p = posisi.get(d.label);
                if (!p) return null;
                const sorot = aktif === i;
                const redup = aktif !== null && !sorot;
                return (
                  <circle
                    key={d.label}
                    cx="18"
                    cy="18"
                    r="15.9155"
                    fill="none"
                    stroke={d.warna}
                    strokeWidth={sorot ? 5.2 : 4}
                    strokeLinecap="butt"
                    strokeDasharray={`${Math.max(0, p.panjang - (iris.length > 1 ? CELAH : 0))} ${KELILING}`}
                    strokeDashoffset={-p.awal}
                    opacity={redup ? 0.35 : 1}
                    onMouseEnter={() => setAktif(i)}
                    onMouseLeave={() => setAktif(null)}
                    className="cursor-pointer transition-all duration-200"
                    style={{ animation: `isi-donat 0.9s cubic-bezier(0.22,1,0.36,1) ${i * 90}ms both` }}
                  />
                );
              })
            : null}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span key={dipilih?.label ?? "total"} className="animate-membesar text-3xl font-extrabold leading-none tabular-nums">
            {dipilih ? dipilih.nilai : total}
          </span>
          <span className="mt-1 max-w-[6.5rem] truncate text-xs text-neutral">
            {dipilih ? `${dipilih.label} · ${total ? Math.round((dipilih.nilai / total) * 100) : 0}%` : `${satuan} · ${judulTengah.toLowerCase()}`}
          </span>
        </div>
      </div>

      <ul className="w-full min-w-0 space-y-1">
        {data.map((d, i) => {
          const isi = (
            <>
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: d.warna }} aria-hidden />
              <span className="flex-1 truncate">{d.label}</span>
              <span className="font-bold tabular-nums">{d.nilai}</span>
              <span className="w-10 text-right text-xs text-neutral tabular-nums">{total ? Math.round((d.nilai / total) * 100) : 0}%</span>
            </>
          );
          const kelas = cn("flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-sm transition-all max-sm:py-2.5", aktif === i ? "bg-muted translate-x-1" : "hover:bg-muted/70");
          return (
            <li key={d.label} onMouseEnter={() => setAktif(i)} onMouseLeave={() => setAktif(null)}>
              {d.href ? (
                <Link href={d.href} className={kelas} onFocus={() => setAktif(i)} onBlur={() => setAktif(null)}>
                  {isi}
                </Link>
              ) : (
                <div className={kelas}>{isi}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
