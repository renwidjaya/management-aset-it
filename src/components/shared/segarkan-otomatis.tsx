// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { cn } from "@/lib/utils/cn";

const JEDA_MS = 60_000;

function jam(): string {
  return new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Jakarta" }).replace(/\./g, ":");
}

/** Tombol "Perbarui" dengan pembaruan otomatis tiap menit selama tab terlihat. */
export function SegarkanOtomatis() {
  const router = useRouter();
  const [memuat, mulai] = useTransition();
  const [terakhir, setTerakhir] = useState<string | null>(null);

  function segarkan() {
    mulai(() => {
      router.refresh();
      setTerakhir(jam());
    });
  }

  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
        setTerakhir(jam());
      }
    }, JEDA_MS);
    return () => clearInterval(t);
  }, [router]);

  return (
    <button
      type="button"
      onClick={segarkan}
      disabled={memuat}
      title="Data diperbarui otomatis setiap menit"
      className="group flex items-center gap-2 max-sm:flex-none! max-sm:py-2.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold text-neutral shadow-sm transition-all hover:-translate-y-px hover:text-foreground active:scale-95"
    >
      <RefreshCw className={cn("h-3.5 w-3.5 transition-transform duration-500 group-hover:rotate-180", memuat && "animate-spin")} aria-hidden />
      {terakhir ? `Diperbarui ${terakhir}` : "Perbarui data"}
    </button>
  );
}
