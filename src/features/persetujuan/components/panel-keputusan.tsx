// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, MessageSquareWarning, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { FormDialog } from "@/components/shared/form-dialog";
import { FormField } from "@/components/shared/form-field";
import { tampilkanToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import type { Keputusan } from "@/features/persetujuan/types";
import { skemaKeputusan } from "@/lib/validations/persetujuan";
import { putuskanPeminjamanAksi } from "@/server/actions/persetujuan.actions";

interface NilaiForm {
  keputusan: Keputusan;
  komentar: string;
}

const JUDUL: Record<Keputusan, { judul: string; simpan: string; petunjuk: string }> = {
  APPROVED: { judul: "Setujui Peminjaman", simpan: "Setujui", petunjuk: "Aset akan berstatus Dipinjam. Komentar bersifat opsional." },
  REJECTED: { judul: "Tolak Peminjaman", simpan: "Tolak", petunjuk: "Alasan penolakan wajib diisi. Status aset tidak berubah." },
  REVISION_REQUESTED: { judul: "Minta Revisi", simpan: "Minta Revisi", petunjuk: "Jelaskan bagian yang perlu diperbaiki Admin." },
};

export function PanelKeputusan({ idPeminjaman }: { idPeminjaman: number }) {
  const router = useRouter();
  const [pilihan, setPilihan] = useState<Keputusan | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NilaiForm>({
    resolver: zodResolver(skemaKeputusan) as unknown as Resolver<NilaiForm>,
    defaultValues: { keputusan: "APPROVED", komentar: "" },
  });

  function buka(k: Keputusan) {
    reset({ keputusan: k, komentar: "" });
    setPilihan(k);
  }

  async function kirim(nilai: NilaiForm) {
    const hasil = await putuskanPeminjamanAksi(idPeminjaman, nilai);
    if (hasil.sukses) {
      tampilkanToast("sukses", hasil.pesan ?? "Keputusan tersimpan.");
      setPilihan(null);
      router.refresh();
      return;
    }
    for (const [bidang, pesan] of Object.entries(hasil.galat ?? {})) setError(bidang as keyof NilaiForm, { message: pesan });
    tampilkanToast("bahaya", hasil.pesan);
    // keputusan bentrok (mis. sudah diputuskan): muat ulang agar tampilan sesuai kondisi terbaru
    if (!hasil.galat) router.refresh();
  }

  const info = pilihan ? JUDUL[pilihan] : null;
  return (
    <>
      <Button varian="sukses" onClick={() => buka("APPROVED")}>
        <Check className="h-4 w-4" /> Setujui
      </Button>
      <Button varian="garis" onClick={() => buka("REVISION_REQUESTED")}>
        <MessageSquareWarning className="h-4 w-4" /> Minta Revisi
      </Button>
      <Button varian="bahaya" onClick={() => buka("REJECTED")}>
        <X className="h-4 w-4" /> Tolak
      </Button>
      <FormDialog
        terbuka={pilihan !== null}
        onTutup={() => setPilihan(null)}
        onSubmit={handleSubmit(kirim)}
        judul={info?.judul ?? ""}
        deskripsi={info?.petunjuk}
        teksSimpan={info?.simpan}
        menyimpan={isSubmitting}
      >
        <FormField label="Komentar" htmlFor="komentar-keputusan" galat={errors.komentar?.message} wajib={pilihan !== null && pilihan !== "APPROVED"}>
          <Textarea id="komentar-keputusan" aria-invalid={!!errors.komentar} {...register("komentar")} />
        </FormField>
      </FormDialog>
    </>
  );
}
