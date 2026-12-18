// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

interface ConfirmDialogProps {
  terbuka: boolean;
  onTutup: () => void;
  onKonfirmasi: () => void;
  judul: string;
  deskripsi?: string;
  teksKonfirmasi?: string;
  bahaya?: boolean;
  memproses?: boolean;
}

export function ConfirmDialog({
  terbuka,
  onTutup,
  onKonfirmasi,
  judul,
  deskripsi,
  teksKonfirmasi = "Ya, lanjutkan",
  bahaya = false,
  memproses = false,
}: ConfirmDialogProps) {
  return (
    <Dialog terbuka={terbuka} onTutup={onTutup} judul={judul} deskripsi={deskripsi}>
      <div className="flex flex-col-reverse gap-2 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end">
        <Button varian="garis" onClick={onTutup} disabled={memproses}>
          Batal
        </Button>
        <Button varian={bahaya ? "bahaya" : "utama"} onClick={onKonfirmasi} disabled={memproses}>
          {memproses ? "Memproses..." : teksKonfirmasi}
        </Button>
      </div>
    </Dialog>
  );
}
