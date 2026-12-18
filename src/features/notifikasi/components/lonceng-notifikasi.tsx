// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { Bell, BellOff, CheckCircle2, Clock, Info, XCircle, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DataNotifikasi, NadaNotifikasi } from "@/features/notifikasi/types";
import { cn } from "@/lib/utils/cn";
import { formatWaktu } from "@/lib/utils/format";

const IKON: Record<NadaNotifikasi, { ikon: LucideIcon; kelas: string }> = {
  peringatan: { ikon: Clock, kelas: "bg-warning/20 text-warning-text" },
  sukses: { ikon: CheckCircle2, kelas: "bg-success/15 text-success" },
  bahaya: { ikon: XCircle, kelas: "bg-danger/15 text-danger" },
  info: { ikon: Info, kelas: "bg-primary/15 text-primary" },
};

type Status = "diam" | "memuat" | "siap" | "galat";

/** Lonceng di header: klik untuk melihat daftar notifikasi (panel di desktop, kartu di bawah header pada ponsel). */
export function LoncengNotifikasi({ jumlah }: { jumlah: number }) {
  const [terbuka, setTerbuka] = useState(false);
  const [status, setStatus] = useState<Status>("diam");
  const [data, setData] = useState<DataNotifikasi | null>(null);
  const bungkus = useRef<HTMLDivElement>(null);

  const muat = useCallback(async () => {
    setStatus("memuat");
    try {
      const res = await fetch("/api/v1/notifikasi", { cache: "no-store" });
      const json = (await res.json()) as { sukses: boolean; data?: DataNotifikasi };
      if (!res.ok || !json.sukses || !json.data) throw new Error("gagal");
      setData(json.data);
      setStatus("siap");
    } catch {
      setStatus("galat");
    }
  }, []);

  function alihkan() {
    const buka = !terbuka;
    setTerbuka(buka);
    if (buka) void muat();
  }

  useEffect(() => {
    if (!terbuka) return;
    const luar = (e: PointerEvent) => {
      if (bungkus.current && !bungkus.current.contains(e.target as Node)) setTerbuka(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTerbuka(false);
    };
    document.addEventListener("pointerdown", luar);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", luar);
      document.removeEventListener("keydown", esc);
    };
  }, [terbuka]);

  return (
    <div ref={bungkus} className="relative">
      <button
        type="button"
        onClick={alihkan}
        aria-label={jumlah > 0 ? `Notifikasi, ${jumlah} perlu ditindak` : "Notifikasi"}
        aria-expanded={terbuka}
        aria-haspopup="dialog"
        className={cn("relative rounded-full p-2 text-neutral transition-all hover:bg-muted hover:text-foreground active:scale-90", terbuka && "bg-muted text-foreground")}
      >
        <Bell className={cn("h-5 w-5", jumlah > 0 && !terbuka && "animate-lonceng")} />
        {jumlah > 0 ? (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 animate-denyut items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-primary-foreground">
            {jumlah}
          </span>
        ) : null}
      </button>

      {terbuka ? (
        <div
          role="dialog"
          aria-label="Notifikasi"
          className="animate-membesar fixed inset-x-3 top-[4.5rem] z-50 origin-top-right overflow-hidden rounded-2xl border border-border bg-card shadow-[0_20px_50px_-12px_rgb(0_0_0/0.35)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[24rem]"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="text-sm font-bold">{data?.judulDaftar ?? "Notifikasi"}</p>
            {data && data.jumlah > 0 ? <span className="rounded-full bg-danger/15 px-2 py-0.5 text-xs font-bold text-danger">{data.jumlah} baru</span> : null}
          </div>

          <div className="max-h-[min(60vh,26rem)] overflow-y-auto">
            {status === "memuat" && !data ? (
              <div className="space-y-3 p-4" role="status" aria-label="Memuat notifikasi">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex gap-3">
                    <div className="kerangka h-9 w-9 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <div className="kerangka h-3.5 w-3/4 rounded" />
                      <div className="kerangka h-3 w-1/2 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : status === "galat" ? (
              <div role="alert" className="px-4 py-8 text-center text-sm">
                <p className="font-semibold text-danger">Notifikasi belum bisa dimuat.</p>
                <button type="button" onClick={() => void muat()} className="mt-2 rounded-full bg-muted px-3.5 py-1.5 text-xs font-semibold transition-colors hover:bg-border">
                  Coba lagi
                </button>
              </div>
            ) : data && data.item.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-neutral">
                  <BellOff className="h-5 w-5" aria-hidden />
                </span>
                <p className="text-sm font-bold">Semua beres</p>
                <p className="text-xs text-neutral">Belum ada notifikasi untuk saat ini.</p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {data?.item.map((n, i) => {
                  const { ikon: Ikon, kelas } = IKON[n.nada];
                  return (
                    <li key={n.id} className="urut" style={{ "--urut": i } as React.CSSProperties}>
                      <Link href={n.href} onClick={() => setTerbuka(false)} className="flex gap-3 px-4 py-3 transition-colors hover:bg-muted/70 active:bg-muted">
                        <span className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full", kelas)}>
                          <Ikon className="h-[18px] w-[18px]" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold">{n.judul}</span>
                          <span className="line-clamp-2 text-xs text-neutral">{n.teks}</span>
                          <span className="mt-1 block text-[11px] text-neutral">{formatWaktu(n.waktu)}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {data ? (
            <Link href={data.hrefSemua} onClick={() => setTerbuka(false)} className="block border-t border-border px-4 py-3 text-center text-sm font-bold text-primary transition-colors hover:bg-muted/70">
              Lihat semua
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
