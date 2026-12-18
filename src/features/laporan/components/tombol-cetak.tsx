// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use client";

import { Printer } from "lucide-react";
import { useTransition } from "react";
import { tampilkanToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { catatCetakAksi } from "@/server/actions/laporan.actions";

/** Mencatat cetak di server, lalu membuka dialog cetak peramban. */
export function TombolCetak({ jenis, query }: { jenis: string; query: string }) {
  const [memproses, mulai] = useTransition();
  function cetak() {
    mulai(async () => {
      const hasil = await catatCetakAksi(jenis, query);
      if (!hasil.sukses) {
        tampilkanToast("bahaya", hasil.pesan);
        return;
      }
      window.print();
    });
  }
  return (
    <Button varian="garis" onClick={cetak} disabled={memproses}>
      <Printer className="h-4 w-4" /> {memproses ? "Menyiapkan..." : "Cetak"}
    </Button>
  );
}
