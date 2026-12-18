// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { ChevronRight, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Lambang } from "@/components/layouts/logo";
import { PengaturanTampilan } from "@/components/shared/pengaturan-tampilan";
import { LoncengNotifikasi } from "@/features/notifikasi/components/lonceng-notifikasi";
import { LABEL_SEGMEN } from "@/lib/navigasi";
import { ambilLabelJalur, langgananLabelJalur, versiLabelJalur } from "@/lib/utils/label-jalur";
import { keluar } from "@/server/actions/auth.actions";
import type { PenggunaSesi } from "@/types";

const LABEL_PERAN = { admin: "Admin", kepala_cabang: "Kepala Cabang" } as const;

interface HeaderProps {
  pengguna: PenggunaSesi;
  /** Jumlah notifikasi belum dibaca (mis. persetujuan pending). Diisi mulai Phase 8. */
  jumlahNotifikasi?: number;
}

/** Segmen detail yang tidak punya halaman sendiri (hanya ada /ubah), ditampilkan sebagai teks biasa. */
const TANPA_HALAMAN = /^\/pengguna\/[^/]+$/;

function Breadcrumb() {
  const pathname = usePathname();
  useSyncExternalStore(langgananLabelJalur, versiLabelJalur, () => 0);
  const segmen = pathname.split("/").filter(Boolean);
  return (
    <nav aria-label="Breadcrumb" className="hidden items-center gap-1 text-sm text-neutral sm:flex">
      {segmen.map((s, i) => {
        const href = `/${segmen.slice(0, i + 1).join("/")}`;
        const label = LABEL_SEGMEN[s] ?? ambilLabelJalur(href) ?? decodeURIComponent(s);
        const terakhir = i === segmen.length - 1;
        return (
          <span key={href} className="flex items-center gap-1">
            {i > 0 ? <ChevronRight className="h-3.5 w-3.5" aria-hidden /> : null}
            {terakhir || TANPA_HALAMAN.test(href) ? (
              <span aria-current={terakhir ? "page" : undefined} className={terakhir ? "font-medium text-foreground" : undefined}>
                {label}
              </span>
            ) : (
              <Link href={href} className="hover:text-foreground">
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function Header({ pengguna, jumlahNotifikasi = 0 }: HeaderProps) {
  const inisial = pengguna.nama.trim().charAt(0).toUpperCase() || "?";
  return (
    <header className="flex h-16 items-center justify-between sticky top-0 z-30 border-b border-border bg-card/85 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" aria-label="Ke dashboard" className="lg:hidden">
          <Lambang ukuran={34} />
        </Link>
        <Breadcrumb />
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        <PengaturanTampilan />
        <LoncengNotifikasi jumlah={jumlahNotifikasi} />
        <div className="flex items-center gap-3">
          <div aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#3b6df0] to-[#12a58a] text-sm font-bold text-white shadow-sm">
            {inisial}
          </div>
          <div className="hidden leading-tight sm:block">
            <p className="text-sm font-bold">{pengguna.nama}</p>
            <p className="text-xs text-neutral">{LABEL_PERAN[pengguna.peran]}</p>
          </div>
          <form action={keluar}>
            <button type="submit" aria-label="Keluar" title="Keluar" className="rounded-full p-2 text-neutral transition-colors hover:bg-danger/10 hover:text-danger">
              <LogOut className="h-5 w-5" />
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
