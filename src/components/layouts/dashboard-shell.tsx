// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { useState, type ReactNode } from "react";
import { NavigasiBawah } from "@/components/layouts/navigasi-bawah";
import { Header } from "@/components/layouts/header";
import { Sidebar } from "@/components/layouts/sidebar";
import type { PenggunaSesi } from "@/types";

/** Kerangka halaman terproteksi: sidebar (drawer di ponsel), header, dan area konten. */
export function DashboardShell({
  pengguna,
  jumlahNotifikasi,
  children,
}: {
  pengguna: PenggunaSesi;
  jumlahNotifikasi?: number;
  children: ReactNode;
}) {
  const [menuTerbuka, setMenuTerbuka] = useState(false);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen border-r border-border lg:block">
        <Sidebar peran={pengguna.peran} />
      </aside>

      {menuTerbuka ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Tutup menu" className="absolute inset-0 animate-muncul bg-black/50 backdrop-blur-sm" onClick={() => setMenuTerbuka(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] animate-masuk-kiri border-r border-border shadow-2xl">
            <Sidebar peran={pengguna.peran} onNavigasi={() => setMenuTerbuka(false)} />
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-col">
        <Header pengguna={pengguna} jumlahNotifikasi={jumlahNotifikasi} />
        <main className="flex-1 p-4 pb-28 sm:p-6 sm:pb-28 lg:pb-6">{children}</main>
      </div>
      <NavigasiBawah peran={pengguna.peran} jumlahNotifikasi={jumlahNotifikasi} onBukaMenu={() => setMenuTerbuka(true)} />
    </div>
  );
}
