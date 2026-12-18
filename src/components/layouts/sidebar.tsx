// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/layouts/logo";
import { IKON } from "@/components/layouts/ikon-menu";
import { navigasiUntuk } from "@/lib/navigasi";
import { cn } from "@/lib/utils/cn";
import type { Peran } from "@/types";


export function Sidebar({ peran, onNavigasi }: { peran: Peran; onNavigasi?: () => void }) {
  const pathname = usePathname();
  const item = navigasiUntuk(peran);

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="flex h-16 items-center border-b border-border px-5">
        <Link href="/dashboard" onClick={onNavigasi} aria-label="Ke dashboard" className="transition-transform hover:scale-[1.03]">
          <Logo tinggi={36} />
        </Link>
      </div>
      <nav aria-label="Menu utama" className="flex-1 space-y-1 overflow-y-auto p-3">
        {item.map((menu, i) => {
          const Ikon = IKON[menu.ikon];
          const aktif = pathname === menu.href || pathname.startsWith(`${menu.href}/`);
          return (
            <Link
              key={menu.href}
              href={menu.href}
              onClick={onNavigasi}
              aria-current={aktif ? "page" : undefined}
              style={{ "--urut": i } as React.CSSProperties}
              className={cn(
                "urut group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-200",
                aktif ? "bg-primary/12 text-primary" : "text-neutral hover:translate-x-1 hover:bg-muted hover:text-foreground",
              )}
            >
              <span
                aria-hidden
                className={cn("absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-primary transition-all duration-300", aktif ? "opacity-100" : "scale-y-0 opacity-0")}
              />
              <Ikon className={cn("h-[18px] w-[18px] shrink-0 transition-transform duration-200", aktif ? "scale-110" : "group-hover:scale-110")} aria-hidden />
              {menu.label}
            </Link>
          );
        })}
      </nav>
      <div className="m-3 rounded-2xl bg-muted p-3 text-xs leading-relaxed text-neutral">
        <p className="font-bold text-foreground">Butuh bantuan?</p>
        <p>Hubungi Admin cabang untuk akun atau akses baru.</p>
      </div>
    </div>
  );
}
