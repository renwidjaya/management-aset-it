// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { useId } from "react";
import { cn } from "@/lib/utils/cn";

export const NAMA_APLIKASI = "Bank Panin";
export const NAMA_ORGANISASI = "Cabang Gading Serpong";

/**
 * Lambang: bingkai kotak membulat dengan tiga lingkaran bertakik dan satu lingkaran kecil penghubung.
 * Digambar sebagai SVG sebaris agar warnanya ikut tema (`text-*`) dan bisa dianimasikan.
 */
export function Lambang({ ukuran = 40, animasi = false, putih = false, className }: { ukuran?: number; animasi?: boolean; putih?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  const muncul = (urut: number) =>
    animasi
      ? { style: { transformBox: "fill-box" as const, transformOrigin: "center", animation: `letup 0.6s cubic-bezier(0.34,1.56,0.64,1) ${0.2 + urut * 0.15}s both` } }
      : {};
  return (
    <svg
      viewBox="0 0 100 100"
      width={ukuran}
      height={ukuran}
      role="img"
      aria-label={`${NAMA_APLIKASI} ${NAMA_ORGANISASI}`}
      className={cn("shrink-0", putih ? "text-white" : "text-[#3a7dc3] dark:text-[#6fa8e8]", className)}
    >
      <defs>
        <mask id={`${id}-takik`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
          <rect width="100" height="100" fill="#fff" />
          <circle cx="50.2" cy="21.3" r="4.3" fill="#000" />
          <circle cx="21.7" cy="73.6" r="4.3" fill="#000" />
          <circle cx="78.1" cy="73.6" r="4.3" fill="#000" />
        </mask>
      </defs>
      <rect
        x="4"
        y="4"
        width="92"
        height="92"
        rx="17"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.6"
        pathLength={1}
        style={animasi ? { strokeDasharray: 1, strokeDashoffset: 1, animation: "gambar-garis 0.9s ease 0s forwards" } : undefined}
      />
      <g fill="currentColor" mask={`url(#${id}-takik)`}>
        <circle cx="50.2" cy="34.2" r="16" {...muncul(0)} />
        <circle cx="32" cy="66" r="16.2" {...muncul(1)} />
        <circle cx="67.9" cy="66" r="16.2" {...muncul(2)} />
      </g>
      <circle cx="50" cy="54.9" r="4.7" fill="currentColor" {...muncul(3)} />
    </svg>
  );
}

/**
 * Logo aplikasi. `kompak` hanya menampilkan lambang.
 * `terang` dipakai di atas latar berwarna (lambang dan teks putih).
 */
export function Logo({ kompak = false, tinggi = 40, terang = false, animasi = false }: { kompak?: boolean; tinggi?: number; terang?: boolean; animasi?: boolean }) {
  if (kompak) return <Lambang ukuran={tinggi} animasi={animasi} putih={terang} />;
  return (
    <div className="flex items-center gap-3">
      <Lambang ukuran={tinggi} animasi={animasi} putih={terang} />
      <div className="leading-none">
        <p className={cn("font-extrabold tracking-tight", terang ? "text-white" : "text-foreground")} style={{ fontSize: tinggi * 0.5 }}>
          {NAMA_APLIKASI}
        </p>
        <p className={cn("mt-1 font-semibold uppercase tracking-[0.18em]", terang ? "text-white/75" : "text-neutral")} style={{ fontSize: Math.max(9, tinggi * 0.24) }}>
          {NAMA_ORGANISASI}
        </p>
      </div>
    </div>
  );
}
