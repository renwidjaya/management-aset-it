// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { FormField } from "@/components/shared/form-field";
import { tampilkanToast } from "@/components/shared/toast";
import { Button, varianTombol } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { InputTanggal } from "@/components/ui/input-tanggal";
import { Select, Textarea } from "@/components/ui/input";
import { skemaLaporPemeliharaan } from "@/lib/validations/pemeliharaan";
import { laporPemeliharaanAksi } from "@/server/actions/pemeliharaan.actions";

interface NilaiForm {
  idAset: string;
  tanggalLaporan: string;
  deskripsi: string;
}

export function FormPemeliharaan({ asetTersedia, hariIni, idAsetAwal }: { asetTersedia: { id: number; label: string }[]; hariIni: string; idAsetAwal?: string }) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NilaiForm>({
    resolver: zodResolver(skemaLaporPemeliharaan) as unknown as Resolver<NilaiForm>,
    defaultValues: { idAset: idAsetAwal ?? "", tanggalLaporan: hariIni, deskripsi: "" },
  });

  async function kirim(nilai: NilaiForm) {
    const hasil = await laporPemeliharaanAksi(nilai);
    if (hasil.sukses) {
      tampilkanToast("sukses", hasil.pesan ?? "Tersimpan.");
      const id = (hasil.data as { id: number } | undefined)?.id;
      router.replace(id ? `/pemeliharaan/${id}` : "/pemeliharaan");
      router.refresh();
      return;
    }
    for (const [bidang, pesan] of Object.entries(hasil.galat ?? {})) setError(bidang as keyof NilaiForm, { message: pesan });
    tampilkanToast("bahaya", hasil.pesan);
  }

  return (
    <form onSubmit={handleSubmit(kirim)} noValidate className="max-w-3xl space-y-6">
      <Card>
        <CardContent className="grid grid-cols-1 gap-4 pt-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField label="Aset" htmlFor="idAset" galat={errors.idAset?.message} petunjuk="Hanya aset berstatus Tersedia. Aset akan berstatus Pemeliharaan." wajib>
              <Select id="idAset" aria-invalid={!!errors.idAset} {...register("idAset")}>
                <option value="">Pilih aset</option>
                {asetTersedia.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
          <FormField label="Tanggal laporan" htmlFor="tanggalLaporan" galat={errors.tanggalLaporan?.message} wajib>
            <InputTanggal id="tanggalLaporan" aria-invalid={!!errors.tanggalLaporan} {...register("tanggalLaporan")} />
          </FormField>
          <div className="sm:col-span-2">
            <FormField label="Deskripsi masalah" htmlFor="deskripsi" galat={errors.deskripsi?.message} wajib>
              <Textarea id="deskripsi" aria-invalid={!!errors.deskripsi} {...register("deskripsi")} />
            </FormField>
          </div>
        </CardContent>
      </Card>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href="/pemeliharaan" className={varianTombol({ varian: "garis" })}>
          Batal
        </Link>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Menyimpan..." : "Laporkan"}
        </Button>
      </div>
    </form>
  );
}
