// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IKON } from "@/components/layouts/ikon-menu";
import { navigasiUntuk } from "@/lib/navigasi";
import { cn } from "@/lib/utils/cn";
import type { Peran } from "@/types";

/** Urutan prioritas menu yang tampil di bilah bawah (ponsel); sisanya lewat tombol "Menu". */
const PRIORITAS = ["/dashboard", "/aset", "/persetujuan", "/peminjaman", "/pemeliharaan"];

export function NavigasiBawah({ peran, jumlahNotifikasi = 0, onBukaMenu }: { peran: Peran; jumlahNotifikasi?: number; onBukaMenu: () => void }) {
  const pathname = usePathname();
  const semua = navigasiUntuk(peran);
  const utama = PRIORITAS.map((h) => semua.find((m) => m.href === h)).filter((m) => m !== undefined).slice(0, 4);

  const kelas = (aktif: boolean) =>
    cn("relative flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-[11px] font-semibold transition-all active:scale-90", aktif ? "text-primary" : "text-neutral");

  return (
    <nav
      aria-label="Menu utama (ponsel)"
      className="tanpa-cetak fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/90 px-2 pt-1.5 backdrop-blur-xl lg:hidden"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto flex max-w-lg items-stretch">
        {utama.map((m) => {
          const Ikon = IKON[m.ikon];
          const aktif = pathname === m.href || pathname.startsWith(`${m.href}/`);
          const lencana = m.href === "/persetujuan" ? jumlahNotifikasi : 0;
          return (
            <Link key={m.href} href={m.href} aria-current={aktif ? "page" : undefined} className={kelas(aktif)}>
              <span className={cn("relative flex h-8 w-14 items-center justify-center rounded-full transition-all duration-300", aktif && "bg-primary/14")}>
                <Ikon className={cn("h-[22px] w-[22px] transition-transform", aktif && "scale-110")} aria-hidden />
                {lencana > 0 ? (
                  <span className="absolute right-2 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-primary-foreground">{lencana}</span>
                ) : null}
              </span>
              <span className="max-w-full truncate px-1">{m.label.replace("Manajemen ", "")}</span>
            </Link>
          );
        })}
        <button type="button" onClick={onBukaMenu} className={kelas(false)}>
          <span className="flex h-8 w-14 items-center justify-center rounded-full">
            <Menu className="h-[22px] w-[22px]" aria-hidden />
          </span>
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
}
