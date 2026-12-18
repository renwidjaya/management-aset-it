// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { useEffect } from "react";
import { aturLabelJalur } from "@/lib/utils/label-jalur";

/** Tidak menampilkan apa pun; hanya memberi tahu breadcrumb nama halaman detail ini. */
export function AturLabelJalur({ href, label }: { href: string; label: string }) {
  useEffect(() => {
    aturLabelJalur(href, label);
  }, [href, label]);
  return null;
}
