// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

interface DialogProps {
  terbuka: boolean;
  onTutup: () => void;
  judul: string;
  deskripsi?: string;
  children?: ReactNode;
  className?: string;
}

/** Dialog modal memakai elemen <dialog> bawaan browser (fokus & tombol Esc ditangani browser). */
export function Dialog({ terbuka, onTutup, judul, deskripsi, children, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (terbuka && !el.open) el.showModal();
    if (!terbuka && el.open) el.close();
  }, [terbuka]);

  return (
    <dialog
      ref={ref}
      onClose={onTutup}
      onClick={(e) => {
        if (e.target === ref.current) onTutup();
      }}
      className={cn(
        "m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl max-sm:mb-0 max-sm:mt-auto max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:max-h-[92dvh] border border-border bg-card p-0 text-left text-foreground shadow-2xl backdrop:bg-black/50",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-bold">{judul}</h2>
          {deskripsi ? <p className="mt-1 text-sm text-neutral">{deskripsi}</p> : null}
        </div>
        <button type="button" onClick={onTutup} aria-label="Tutup" className="rounded-full p-1.5 text-neutral transition-colors hover:bg-muted hover:text-foreground max-sm:p-2.5">
          <X className="h-4 w-4" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
