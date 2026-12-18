// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/utils/cn";

interface PanelMelayangProps {
  buka: boolean;
  onTutup: () => void;
  /** Elemen pemicu; panel diletakkan di bawah (atau di atas bila ruang kurang) elemen ini. */
  jangkar: RefObject<HTMLElement | null>;
  /** Lebar minimum panel (px) di layar lebar. */
  lebarMin?: number;
  label: string;
  id?: string;
  className?: string;
  children: ReactNode;
}

const PONSEL = "(max-width: 639px)";

/**
 * Panel melayang memakai Popover API (lapisan teratas browser), sehingga tidak terpotong oleh
 * dialog atau kontainer yang bisa di-scroll. Di ponsel tampil sebagai panel di bagian atas layar
 * agar tidak tertutup keyboard.
 */
export function PanelMelayang({ buka, onTutup, jangkar, lebarMin = 0, label, id, className, children }: PanelMelayangProps) {
  const panel = useRef<HTMLDivElement>(null);
  const tutupRef = useRef(onTutup);
  useEffect(() => {
    tutupRef.current = onTutup;
  });

  useEffect(() => {
    const el = panel.current;
    const anchor = jangkar.current;
    if (!el || !anchor) return;
    if (!buka) {
      if (el.matches(":popover-open")) el.hidePopover();
      return;
    }
    if (!el.matches(":popover-open")) el.showPopover();

    const letakkan = () => {
      const r = anchor.getBoundingClientRect();
      const s = el.style;
      s.inset = "auto";
      s.margin = "0";
      if (window.matchMedia(PONSEL).matches) {
        s.left = "0.75rem";
        s.right = "0.75rem";
        s.width = "auto";
        s.top = "4.5rem";
        s.bottom = "auto";
        s.maxHeight = "min(26rem, 60dvh)";
        return;
      }
      const lebar = Math.max(r.width, lebarMin);
      const kiri = Math.max(8, Math.min(r.left, window.innerWidth - lebar - 8));
      const bawah = window.innerHeight - r.bottom - 14;
      const atas = r.top - 14;
      const tinggi = Math.min(el.scrollHeight, 400);
      const keAtas = bawah < Math.min(tinggi, 260) && atas > bawah;
      s.left = `${kiri}px`;
      s.right = "auto";
      s.width = `${lebar}px`;
      if (keAtas) {
        s.top = "auto";
        s.bottom = `${window.innerHeight - r.top + 6}px`;
        s.maxHeight = `${Math.min(400, atas)}px`;
      } else {
        s.bottom = "auto";
        s.top = `${r.bottom + 6}px`;
        s.maxHeight = `${Math.min(400, bawah)}px`;
      }
    };
    letakkan();

    const luar = (e: PointerEvent) => {
      const t = e.target as Node;
      if (el.contains(t) || anchor.contains(t)) return;
      tutupRef.current();
    };
    const tombol = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      tutupRef.current();
      anchor.focus();
    };
    const gulir = (e: Event) => {
      if (e.target instanceof Node && el.contains(e.target)) return;
      letakkan();
    };
    document.addEventListener("pointerdown", luar, true);
    document.addEventListener("keydown", tombol, true);
    window.addEventListener("resize", letakkan);
    window.addEventListener("scroll", gulir, true);
    return () => {
      document.removeEventListener("pointerdown", luar, true);
      document.removeEventListener("keydown", tombol, true);
      window.removeEventListener("resize", letakkan);
      window.removeEventListener("scroll", gulir, true);
    };
  }, [buka, jangkar, lebarMin]);

  return (
    <div
      ref={panel}
      id={id}
      popover="manual"
      role="presentation"
      aria-label={label}
      className={cn("panel-pilihan flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-0 text-foreground shadow-xl shadow-black/10", className)}
    >
      {buka ? children : null}
    </div>
  );
}
