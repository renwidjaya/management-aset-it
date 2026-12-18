// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Undo2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { FormDialog } from "@/components/shared/form-dialog";
import { FormField } from "@/components/shared/form-field";
import { tampilkanToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { InputTanggal } from "@/components/ui/input-tanggal";
import { Select, Textarea } from "@/components/ui/input";
import { skemaPengembalian } from "@/lib/validations/peminjaman";
import { catatPengembalianAksi } from "@/server/actions/peminjaman.actions";

interface NilaiForm {
  tanggalKembali: string;
  kondisiKembali: "layak" | "tidak_layak";
  keteranganKembali: string;
}

export function DialogPengembalian({ idPeminjaman, hariIni }: { idPeminjaman: number; hariIni: string }) {
  const router = useRouter();
  const [terbuka, setTerbuka] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<NilaiForm>({
    resolver: zodResolver(skemaPengembalian) as unknown as Resolver<NilaiForm>,
    defaultValues: { tanggalKembali: hariIni, kondisiKembali: "layak", keteranganKembali: "" },
  });
  const tidakLayak = useWatch({ control, name: "kondisiKembali" }) === "tidak_layak";

  async function kirim(nilai: NilaiForm) {
    const hasil = await catatPengembalianAksi(idPeminjaman, nilai);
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
        onClick={() => {
          reset();
          setTerbuka(true);
        }}
      >
        <Undo2 className="h-4 w-4" /> Catat Pengembalian
      </Button>
      <FormDialog
        terbuka={terbuka}
        onTutup={() => setTerbuka(false)}
        onSubmit={handleSubmit(kirim)}
        judul="Catat Pengembalian Aset"
        deskripsi="Aset akan kembali berstatus Tersedia."
        teksSimpan="Catat Pengembalian"
        menyimpan={isSubmitting}
      >
        <FormField label="Tanggal kembali" htmlFor="tanggalKembali" galat={errors.tanggalKembali?.message} wajib>
          <InputTanggal id="tanggalKembali" aria-invalid={!!errors.tanggalKembali} {...register("tanggalKembali")} />
        </FormField>
        <FormField label="Kondisi saat kembali" htmlFor="kondisiKembali" galat={errors.kondisiKembali?.message} wajib>
          <Select id="kondisiKembali" {...register("kondisiKembali")}>
            <option value="layak">Layak</option>
            <option value="tidak_layak">Tidak Layak</option>
          </Select>
        </FormField>
        {tidakLayak ? (
          <FormField label="Keterangan" htmlFor="keteranganKembali" galat={errors.keteranganKembali?.message} petunjuk="Jelaskan kerusakan; kondisi aset ikut diperbarui." wajib>
            <Textarea id="keteranganKembali" aria-invalid={!!errors.keteranganKembali} {...register("keteranganKembali")} />
          </FormField>
        ) : null}
      </FormDialog>
    </>
  );
}
