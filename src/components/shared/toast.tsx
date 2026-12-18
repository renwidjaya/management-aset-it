// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { mainkanGagal, mainkanSukses, siapkanBunyi } from "@/lib/utils/bunyi";
import { cn } from "@/lib/utils/cn";

type Nada = "sukses" | "bahaya";
interface ItemToast {
  id: number;
  nada: Nada;
  pesan: string;
  keluar: boolean;
}

const NAMA_EVENT = "app:toast";
const DURASI_MS = 4500;
const DURASI_KELUAR_MS = 280;

/** Menampilkan notifikasi (dengan bunyi) dari komponen klien mana pun. */
export function tampilkanToast(nada: Nada, pesan: string): void {
  window.dispatchEvent(new CustomEvent(NAMA_EVENT, { detail: { nada, pesan } }));
}

function Ikon({ nada }: { nada: Nada }) {
  const sukses = nada === "sukses";
  return (
    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center">
      <span aria-hidden className={cn("absolute inset-0 rounded-full", sukses ? "bg-success" : "bg-danger")} style={{ animation: "cincin 0.9s ease-out 0.15s both" }} />
      <span
        className={cn("relative flex h-9 w-9 items-center justify-center rounded-full text-white shadow-md", sukses ? "bg-success" : "bg-danger")}
        style={{ animation: `${sukses ? "letup" : "goyang"} 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.1s both` }}
      >
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {sukses ? (
            <path d="M5.5 12.5l4.2 4.2L18.5 8" strokeDasharray="24" strokeDashoffset="24" style={{ animation: "gambar-garis 0.4s ease 0.3s forwards" }} />
          ) : (
            <path d="M7.5 7.5l9 9M16.5 7.5l-9 9" />
          )}
        </svg>
      </span>
    </span>
  );
}

/** Area notifikasi di tengah atas; dipasang sekali di layout akar sehingga tersedia juga di halaman login. */
export function Toaster() {
  const [daftar, setDaftar] = useState<ItemToast[]>([]);

  useEffect(() => {
    let nomor = 0;
    const tutup = (id: number) => {
      setDaftar((d) => d.map((t) => (t.id === id ? { ...t, keluar: true } : t)));
      setTimeout(() => setDaftar((d) => d.filter((t) => t.id !== id)), DURASI_KELUAR_MS);
    };
    const dengar = (e: Event) => {
      const { nada, pesan } = (e as CustomEvent<{ nada: Nada; pesan: string }>).detail;
      const id = ++nomor;
      setDaftar((d) => [...d.slice(-2), { id, nada, pesan, keluar: false }]);
      if (nada === "sukses") mainkanSukses();
      else mainkanGagal();
      setTimeout(() => tutup(id), DURASI_MS);
    };
    const tutupManual = (e: Event) => tutup((e as CustomEvent<number>).detail);
    window.addEventListener(NAMA_EVENT, dengar);
    window.addEventListener("app:toast-tutup", tutupManual);
    const lepasBunyi = siapkanBunyi();
    return () => {
      lepasBunyi();
      window.removeEventListener(NAMA_EVENT, dengar);
      window.removeEventListener("app:toast-tutup", tutupManual);
    };
  }, []);

  return (
    <div className="tanpa-cetak pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-[100] flex flex-col items-center gap-2.5 px-4">
      {daftar.map((t) => (
        <div
          key={t.id}
          role={t.nada === "bahaya" ? "alert" : "status"}
          style={{ animation: t.keluar ? `toast-keluar ${DURASI_KELUAR_MS}ms ease forwards` : "toast-masuk 0.6s cubic-bezier(0.22,1,0.36,1) both" }}
          className="pointer-events-auto relative w-full max-w-lg overflow-hidden rounded-2xl border border-border/70 bg-card/90 shadow-[0_18px_40px_-12px_rgb(0_0_0/0.35)] backdrop-blur-xl"
        >
          <div className="flex items-center gap-3.5 py-3 pl-3.5 pr-11">
            <Ikon nada={t.nada} />
            <div className="min-w-0">
              <p className={cn("text-[11px] font-bold uppercase tracking-wider", t.nada === "sukses" ? "text-success" : "text-danger")}>
                {t.nada === "sukses" ? "Berhasil" : "Belum berhasil"}
              </p>
              <p className="text-sm font-medium leading-snug">{t.pesan}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup notifikasi"
            onClick={() => window.dispatchEvent(new CustomEvent("app:toast-tutup", { detail: t.id }))}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-neutral transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <div className="absolute inset-x-0 bottom-0 h-[3px]" aria-hidden>
            <div className={cn("h-full origin-left", t.nada === "sukses" ? "bg-success" : "bg-danger")} style={{ animation: `surut ${DURASI_MS}ms linear forwards` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
