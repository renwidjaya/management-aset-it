// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { Moon, Sun, Volume2, VolumeX } from "lucide-react";
import { useSyncExternalStore } from "react";
import { aturBunyi, bunyiAktif, langgananBunyi } from "@/lib/utils/bunyi";
import { cn } from "@/lib/utils/cn";

const KUNCI_TEMA = "aset:tema";
const EVENT_TEMA = "aset:tema-ubah";

function langgananTema(cb: () => void) {
  window.addEventListener(EVENT_TEMA, cb);
  return () => window.removeEventListener(EVENT_TEMA, cb);
}
const gelapSekarang = () => document.documentElement.classList.contains("dark");

function ubahTema() {
  const gelap = !gelapSekarang();
  document.documentElement.classList.toggle("dark", gelap);
  try {
    window.localStorage.setItem(KUNCI_TEMA, gelap ? "gelap" : "terang");
  } catch {
    /* penyimpanan diblokir: tema tetap berlaku untuk sesi ini */
  }
  window.dispatchEvent(new Event(EVENT_TEMA));
}

const tombol =
  "relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full text-neutral transition-all hover:bg-muted hover:text-foreground active:scale-90";

/** Tombol tema (terang/gelap) dan bunyi notifikasi. */
export function PengaturanTampilan({ className }: { className?: string }) {
  const gelap = useSyncExternalStore(langgananTema, gelapSekarang, () => false);
  const bunyi = useSyncExternalStore(langgananBunyi, bunyiAktif, () => true);

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <button type="button" onClick={() => aturBunyi(!bunyi)} className={tombol} aria-label={bunyi ? "Matikan suara notifikasi" : "Nyalakan suara notifikasi"} aria-pressed={bunyi} title={bunyi ? "Suara aktif" : "Suara mati"}>
        {bunyi ? <Volume2 className="h-[18px] w-[18px]" /> : <VolumeX className="h-[18px] w-[18px]" />}
      </button>
      <button type="button" onClick={ubahTema} className={tombol} aria-label={gelap ? "Ganti ke tampilan terang" : "Ganti ke tampilan gelap"} aria-pressed={gelap} title={gelap ? "Tampilan terang" : "Tampilan gelap"}>
        <Sun className={cn("absolute h-[18px] w-[18px] transition-all duration-500", gelap ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100")} />
        <Moon className={cn("absolute h-[18px] w-[18px] transition-all duration-500", gelap ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0")} />
      </button>
    </div>
  );
}
