// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { tampilkanToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import type { HasilAksi } from "@/types/aksi";

interface Props {
  /** Server action yang sudah di-bind dengan argumennya. */
  aksi: () => Promise<HasilAksi>;
  label: string;
  judul: string;
  deskripsi?: string;
  teksKonfirmasi?: string;
  bahaya?: boolean;
  varian?: "utama" | "garis" | "hantu" | "bahaya";
  ikon?: ReactNode;
}

/** Tombol dengan dialog konfirmasi untuk aksi non-hapus (kirim, batalkan, proses, ...). */
export function TombolKonfirmasi({ aksi, label, judul, deskripsi, teksKonfirmasi, bahaya = false, varian = "garis", ikon }: Props) {
  const router = useRouter();
  const [terbuka, setTerbuka] = useState(false);
  const [memproses, mulai] = useTransition();

  function konfirmasi() {
    mulai(async () => {
      const hasil = await aksi();
      setTerbuka(false);
      if (hasil.sukses) {
        tampilkanToast("sukses", hasil.pesan ?? "Berhasil.");
        router.refresh();
      } else {
        tampilkanToast("bahaya", hasil.pesan);
      }
    });
  }

  return (
    <>
      <Button varian={varian} onClick={() => setTerbuka(true)}>
        {ikon}
        {label}
      </Button>
      <ConfirmDialog
        terbuka={terbuka}
        onTutup={() => setTerbuka(false)}
        onKonfirmasi={konfirmasi}
        judul={judul}
        deskripsi={deskripsi}
        teksKonfirmasi={teksKonfirmasi ?? label}
        bahaya={bahaya}
        memproses={memproses}
      />
    </>
  );
}
