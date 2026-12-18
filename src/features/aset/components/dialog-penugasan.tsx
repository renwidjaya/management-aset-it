// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { FormDialog } from "@/components/shared/form-dialog";
import { FormField } from "@/components/shared/form-field";
import { tampilkanToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { skemaPenugasan } from "@/lib/validations/penugasan";
import { tugaskanAsetAksi } from "@/server/actions/penugasan.actions";

interface NilaiForm {
  penanggungJawab: string;
  catatan: string;
}

export function DialogPenugasan({ idAset, penanggungJawab }: { idAset: number; penanggungJawab: string | null }) {
  const router = useRouter();
  const [terbuka, setTerbuka] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NilaiForm>({
    resolver: zodResolver(skemaPenugasan) as unknown as Resolver<NilaiForm>,
    defaultValues: { penanggungJawab: penanggungJawab ?? "", catatan: "" },
  });

  async function kirim(nilai: NilaiForm) {
    const hasil = await tugaskanAsetAksi(idAset, nilai);
    if (hasil.sukses) {
      tampilkanToast("sukses", hasil.pesan ?? "Tersimpan.");
      setTerbuka(false);
      router.refresh();
      return;
    }
    for (const [bidang, pesan] of Object.entries(hasil.galat ?? {})) setError(bidang as keyof NilaiForm, { message: pesan });
    tampilkanToast("bahaya", hasil.pesan);
  }

  return (
    <>
      <Button
        varian="garis"
        onClick={() => {
          reset({ penanggungJawab: penanggungJawab ?? "", catatan: "" });
          setTerbuka(true);
        }}
      >
        <UserCheck className="h-4 w-4" /> Tugaskan
      </Button>
      <FormDialog
        terbuka={terbuka}
        onTutup={() => setTerbuka(false)}
        onSubmit={handleSubmit(kirim)}
        judul="Tugaskan Penanggung Jawab"
        deskripsi="Perubahan dicatat di riwayat aset."
        teksSimpan="Tugaskan"
        menyimpan={isSubmitting}
      >
        <FormField label="Penanggung jawab" htmlFor="penanggungJawab" galat={errors.penanggungJawab?.message} wajib>
          <Input id="penanggungJawab" autoComplete="off" aria-invalid={!!errors.penanggungJawab} {...register("penanggungJawab")} />
        </FormField>
        <FormField label="Catatan" htmlFor="catatan" galat={errors.catatan?.message}>
          <Textarea id="catatan" {...register("catatan")} />
        </FormField>
      </FormDialog>
    </>
  );
}
