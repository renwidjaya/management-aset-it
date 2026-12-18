// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import Link from "next/link";
import { useState } from "react";
import { LABEL_AKTIVITAS } from "@/features/aset/types";
import type { AktivitasTerbaru as Aktivitas } from "@/features/dashboard/types";
import { formatWaktu } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

type Saring = "semua" | "aset" | "peminjaman" | "pemeliharaan";
const PILIHAN: { nilai: Saring; label: string }[] = [
  { nilai: "semua", label: "Semua" },
  { nilai: "aset", label: "Aset" },
  { nilai: "peminjaman", label: "Peminjaman" },
  { nilai: "pemeliharaan", label: "Pemeliharaan" },
];

function golongan(a: string): Saring {
  if (a.startsWith("peminjaman")) return "peminjaman";
  if (a.startsWith("pemeliharaan")) return "pemeliharaan";
  return "aset";
}

const WARNA: Record<Saring, string> = {
  semua: "bg-neutral",
  aset: "bg-primary",
  peminjaman: "bg-success",
  pemeliharaan: "bg-warning",
};

/** Daftar aktivitas terbaru dengan penyaring jenis. */
export function AktivitasTerbaru({ data }: { data: Aktivitas[] }) {
  const [saring, setSaring] = useState<Saring>("semua");
  const tampil = saring === "semua" ? data : data.filter((a) => golongan(a.aktivitas) === saring);

  return (
    <div>
      <div className="flex flex-wrap gap-1.5 border-b border-border px-5 py-3" role="group" aria-label="Saring aktivitas">
        {PILIHAN.map((p) => (
          <button
            key={p.nilai}
            type="button"
            aria-pressed={saring === p.nilai}
            onClick={() => setSaring(p.nilai)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-semibold transition-all active:scale-95 max-lg:px-3.5 max-lg:py-2 pointer-coarse:px-3.5 pointer-coarse:py-2",
              saring === p.nilai ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted text-neutral hover:text-foreground",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      {tampil.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-neutral">Belum ada aktivitas untuk kategori ini.</p>
      ) : (
        <ul key={saring} className="divide-y divide-border">
          {tampil.map((a, i) => (
            <li key={a.id} className="urut" style={{ "--urut": i } as React.CSSProperties}>
              <Link href={`/aset/${a.idAset}`} className="group flex items-start gap-3 px-5 py-3 text-sm transition-colors hover:bg-muted/60">
                <span className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", WARNA[golongan(a.aktivitas)])} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{LABEL_AKTIVITAS[a.aktivitas] ?? a.aktivitas}</span>
                  <span className="block truncate text-neutral">
                    {a.kodeAset} · {a.namaAset}
                  </span>
                </span>
                <span className="shrink-0 text-right text-xs text-neutral">
                  <span className="block">{a.pelaku}</span>
                  <span className="block">{formatWaktu(a.waktu)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
