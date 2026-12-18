// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { FormDialog } from "@/components/shared/form-dialog";
import { FormField } from "@/components/shared/form-field";
import { tampilkanToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { InputRupiah } from "@/components/ui/input-rupiah";
import { InputTanggal } from "@/components/ui/input-tanggal";
import { Select, Textarea } from "@/components/ui/input";
import { skemaSelesaiPemeliharaan } from "@/lib/validations/pemeliharaan";
import { selesaikanPemeliharaanAksi } from "@/server/actions/pemeliharaan.actions";

interface NilaiForm {
  tanggalSelesai: string;
  biaya: string;
  kondisiSetelah: "layak" | "tidak_layak";
  keteranganKondisi: string;
}

export function DialogSelesai({ idPemeliharaan, hariIni }: { idPemeliharaan: number; hariIni: string }) {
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
    resolver: zodResolver(skemaSelesaiPemeliharaan) as unknown as Resolver<NilaiForm>,
    defaultValues: { tanggalSelesai: hariIni, biaya: "", kondisiSetelah: "layak", keteranganKondisi: "" },
  });
  const tidakLayak = useWatch({ control, name: "kondisiSetelah" }) === "tidak_layak";

  async function kirim(nilai: NilaiForm) {
    const hasil = await selesaikanPemeliharaanAksi(idPemeliharaan, nilai);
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
        <CheckCircle2 className="h-4 w-4" /> Selesaikan
      </Button>
      <FormDialog
        terbuka={terbuka}
        onTutup={() => setTerbuka(false)}
        onSubmit={handleSubmit(kirim)}
        judul="Selesaikan Pemeliharaan"
        deskripsi="Aset akan kembali berstatus Tersedia."
        teksSimpan="Selesaikan"
        menyimpan={isSubmitting}
      >
        <FormField label="Tanggal selesai" htmlFor="tanggalSelesai" galat={errors.tanggalSelesai?.message} wajib>
          <InputTanggal id="tanggalSelesai" aria-invalid={!!errors.tanggalSelesai} {...register("tanggalSelesai")} />
        </FormField>
        <FormField label="Biaya (Rp)" htmlFor="biaya" galat={errors.biaya?.message}>
          <InputRupiah id="biaya" {...register("biaya")} />
        </FormField>
        <FormField label="Kondisi aset setelah perbaikan" htmlFor="kondisiSetelah" galat={errors.kondisiSetelah?.message} wajib>
          <Select id="kondisiSetelah" {...register("kondisiSetelah")}>
            <option value="layak">Layak</option>
            <option value="tidak_layak">Tidak Layak</option>
          </Select>
        </FormField>
        {tidakLayak ? (
          <FormField label="Keterangan kondisi" htmlFor="keteranganKondisi" galat={errors.keteranganKondisi?.message} wajib>
            <Textarea id="keteranganKondisi" aria-invalid={!!errors.keteranganKondisi} {...register("keteranganKondisi")} />
          </FormField>
        ) : null}
      </FormDialog>
    </>
  );
}
