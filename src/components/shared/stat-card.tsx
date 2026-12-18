// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AngkaHitung } from "@/components/shared/angka-hitung";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

const NADA = {
  primer: "bg-primary/12 text-primary",
  sukses: "bg-success/12 text-success",
  peringatan: "bg-warning/20 text-warning-text",
  bahaya: "bg-danger/12 text-danger",
  netral: "bg-neutral/12 text-neutral",
} as const;

interface StatCardProps {
  judul: string;
  nilai: string | number;
  keterangan?: string;
  ikon?: ReactNode;
  nada?: keyof typeof NADA;
  /** Urutan kemunculan (0, 1, 2, ...) untuk animasi bertahap. */
  urut?: number;
  /** Bila diisi, kartu menjadi tautan ke daftar terkait. */
  href?: string;
}

export function StatCard({ judul, nilai, keterangan, ikon, nada = "primer", urut = 0, href }: StatCardProps) {
  const kartu = (
    <Card
      className="urut group relative flex h-full flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
      style={{ "--urut": urut } as React.CSSProperties}
    >
      {ikon ? (
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl sm:h-12 sm:w-12 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110", NADA[nada])}>{ikon}</div>
      ) : null}
      <div className="min-w-0">
        <p className="text-sm text-neutral sm:truncate">{judul}</p>
        <p className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
          {typeof nilai === "number" ? <AngkaHitung nilai={nilai} /> : nilai}
        </p>
        {keterangan ? <p className="text-xs text-neutral sm:truncate">{keterangan}</p> : null}
      </div>
      {href ? <ArrowUpRight className="absolute right-3.5 top-3.5 h-4 w-4 -translate-x-1 translate-y-1 text-neutral opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100" aria-hidden /> : null}
    </Card>
  );
  return href ? (
    <Link href={href} className="block h-full rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      {kartu}
    </Link>
  ) : (
    kartu
  );
}
