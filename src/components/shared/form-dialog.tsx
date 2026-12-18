// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import type { FormEventHandler, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

interface FormDialogProps {
  terbuka: boolean;
  onTutup: () => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  judul: string;
  deskripsi?: string;
  teksSimpan?: string;
  menyimpan?: boolean;
  children: ReactNode;
}

/** Dialog berisi form. Isi form (FormField, Input, ...) dikirim lewat children. */
export function FormDialog({
  terbuka,
  onTutup,
  onSubmit,
  judul,
  deskripsi,
  teksSimpan = "Simpan",
  menyimpan = false,
  children,
}: FormDialogProps) {
  return (
    <Dialog terbuka={terbuka} onTutup={onTutup} judul={judul} deskripsi={deskripsi}>
      <form onSubmit={onSubmit} noValidate>
        <div className="max-h-[60dvh] space-y-4 overflow-y-auto px-5 py-4">{children}</div>
        <div className="flex flex-col-reverse gap-2 border-t border-border px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end">
          <Button varian="garis" onClick={onTutup} disabled={menyimpan}>
            Batal
          </Button>
          <Button type="submit" disabled={menyimpan}>
            {menyimpan ? "Menyimpan..." : teksSimpan}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
