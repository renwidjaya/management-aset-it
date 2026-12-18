// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";

interface PaginationProps {
  halaman: number;
  perHalaman: number;
  total: number;
  /** Path dasar, mis. "/aset". */
  basePath: string;
  /** Query lain yang dipertahankan (q, kondisi, ...). */
  query?: Record<string, string | undefined>;
}

function urlHalaman(basePath: string, query: Record<string, string | undefined>, halaman: number): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v) params.set(k, v);
  params.set("halaman", String(halaman));
  return `${basePath}?${params.toString()}`;
}

export function Pagination({ halaman, perHalaman, total, basePath, query = {} }: PaginationProps) {
  const totalHalaman = Math.max(1, Math.ceil(total / perHalaman));
  const awal = total === 0 ? 0 : (halaman - 1) * perHalaman + 1;
  const akhir = Math.min(total, halaman * perHalaman);
  const kelasTombol = "inline-flex h-9 w-9 pointer-coarse:h-11 pointer-coarse:w-11 items-center justify-center rounded-xl border border-border bg-card text-sm";

  return (
    <nav aria-label="Navigasi halaman" className="mt-4 flex flex-col items-center justify-between gap-3 text-center text-sm text-neutral sm:flex-row sm:text-left">
      <p>
        Menampilkan {awal}–{akhir} dari {total} data
      </p>
      <div className="flex items-center gap-2">
        {halaman > 1 ? (
          <Link href={urlHalaman(basePath, query, halaman - 1)} aria-label="Halaman sebelumnya" className={cn(kelasTombol, "hover:bg-muted")}>
            <ChevronLeft className="h-4 w-4" />
          </Link>
        ) : (
          <span aria-disabled className={cn(kelasTombol, "opacity-40")}>
            <ChevronLeft className="h-4 w-4" />
          </span>
        )}
        <span className="px-2">
          Halaman {halaman} / {totalHalaman}
        </span>
        {halaman < totalHalaman ? (
          <Link href={urlHalaman(basePath, query, halaman + 1)} aria-label="Halaman berikutnya" className={cn(kelasTombol, "hover:bg-muted")}>
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <span aria-disabled className={cn(kelasTombol, "opacity-40")}>
            <ChevronRight className="h-4 w-4" />
          </span>
        )}
      </div>
    </nav>
  );
}
