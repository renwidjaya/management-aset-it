// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { ReactNode } from "react";

/**
 * Baris pencarian + filter yang rapi di semua ukuran layar.
 * Ponsel: kolom pencarian selebar layar, filter berpasangan dua kolom (filter ganjil terakhir melebar penuh).
 * Desktop: satu baris, pencarian di kiri lalu filter dengan lebar seragam.
 */
export function FilterBar({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-3 max-sm:[&>div:first-child]:col-span-2 max-sm:[&>div:last-child:nth-child(even)]:col-span-2">
      {children}
    </div>
  );
}
