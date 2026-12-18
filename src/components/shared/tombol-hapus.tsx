// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { tampilkanToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import type { HasilAksi } from "@/types/aksi";

interface TombolHapusProps {
  /** Server action yang sudah di-bind dengan id, mis. hapusAset.bind(null, id). */
  aksi: () => Promise<HasilAksi>;
  judul: string;
  deskripsi?: string;
  /** Pindah ke halaman ini setelah berhasil (mis. daftar). Bila kosong, halaman di-refresh. */
  tujuanSetelah?: string;
  ikonSaja?: boolean;
  label?: string;
}

export function TombolHapus({ aksi, judul, deskripsi, tujuanSetelah, ikonSaja = false, label = "Hapus" }: TombolHapusProps) {
  const router = useRouter();
  const [terbuka, setTerbuka] = useState(false);
  const [memproses, mulai] = useTransition();

  function konfirmasi() {
    mulai(async () => {
      const hasil = await aksi();
      setTerbuka(false);
      if (hasil.sukses) {
        tampilkanToast("sukses", hasil.pesan ?? "Data berhasil dihapus.");
        if (tujuanSetelah) router.replace(tujuanSetelah);
        router.refresh();
      } else {
        tampilkanToast("bahaya", hasil.pesan);
      }
    });
  }

  return (
    <>
      <Button
        varian="hantu"
        ukuran={ikonSaja ? "ikon" : "sm"}
        className="text-danger hover:bg-danger/10"
        onClick={() => setTerbuka(true)}
        aria-label={`${label}: ${judul}`}
        title={label}
      >
        <Trash2 className="h-4 w-4" aria-hidden />
        {ikonSaja ? null : label}
      </Button>
      <ConfirmDialog
        terbuka={terbuka}
        onTutup={() => setTerbuka(false)}
        onKonfirmasi={konfirmasi}
        judul={judul}
        deskripsi={deskripsi}
        teksKonfirmasi="Ya, hapus"
        bahaya
        memproses={memproses}
      />
    </>
  );
}
