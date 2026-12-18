// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { useEffect, useState } from "react";

/** Angka yang naik pelan dari 0 ke nilai akhir. Nilai akhir tetap ada di HTML awal (aman untuk cetak & pembaca layar). */
export function AngkaHitung({ nilai, durasi = 900 }: { nilai: number; durasi?: number }) {
  const [tampil, setTampil] = useState(nilai);

  useEffect(() => {
    if (nilai === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let bingkai = 0;
    const mulai = performance.now();
    const langkah = (t: number) => {
      const p = Math.min(1, (t - mulai) / durasi);
      const mudah = 1 - Math.pow(1 - p, 3);
      setTampil(Math.round(nilai * mudah));
      if (p < 1) bingkai = requestAnimationFrame(langkah);
    };
    bingkai = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(bingkai);
  }, [nilai, durasi]);

  return <span className="tabular-nums">{tampil.toLocaleString("id-ID")}</span>;
}
