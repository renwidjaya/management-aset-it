// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { FormDialog } from "@/components/shared/form-dialog";
import { FormField } from "@/components/shared/form-field";
import { tampilkanToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import type { LokasiDto } from "@/features/lokasi/types";
import { skemaLokasi } from "@/lib/validations/lokasi";
import { buatLokasiAksi, ubahLokasiAksi } from "@/server/actions/lokasi.actions";

interface NilaiForm {
  cabang: string;
  gedung: string;
  lantai: string;
  ruangan: string;
  keterangan: string;
}

const KOSONG: NilaiForm = { cabang: "", gedung: "", lantai: "", ruangan: "", keterangan: "" };

export function DialogLokasi({ lokasi }: { lokasi?: LokasiDto }) {
  const router = useRouter();
  const [terbuka, setTerbuka] = useState(false);
  const modeUbah = !!lokasi;
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NilaiForm>({ resolver: zodResolver(skemaLokasi) as unknown as Resolver<NilaiForm>, defaultValues: KOSONG });

  function buka() {
    reset(
      lokasi
        ? {
            cabang: lokasi.cabang,
            gedung: lokasi.gedung ?? "",
            lantai: lokasi.lantai ?? "",
            ruangan: lokasi.ruangan ?? "",
            keterangan: lokasi.keterangan ?? "",
          }
        : KOSONG,
    );
    setTerbuka(true);
  }

  async function kirim(nilai: NilaiForm) {
    const hasil = lokasi ? await ubahLokasiAksi(lokasi.id, nilai) : await buatLokasiAksi(nilai);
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
      {modeUbah ? (
        <Button varian="hantu" ukuran="ikon" onClick={buka} aria-label={`Ubah lokasi ${lokasi.cabang}`} title="Ubah">
          <Pencil className="h-4 w-4" />
        </Button>
      ) : (
        <Button onClick={buka}>
          <Plus className="h-4 w-4" /> Tambah Lokasi
        </Button>
      )}
      <FormDialog
        terbuka={terbuka}
        onTutup={() => setTerbuka(false)}
        onSubmit={handleSubmit(kirim)}
        judul={modeUbah ? "Ubah Lokasi" : "Tambah Lokasi"}
        menyimpan={isSubmitting}
      >
        <FormField label="Cabang" htmlFor="cabang" galat={errors.cabang?.message} wajib>
          <Input id="cabang" autoComplete="off" aria-invalid={!!errors.cabang} {...register("cabang")} />
        </FormField>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Gedung" htmlFor="gedung" galat={errors.gedung?.message}>
            <Input id="gedung" autoComplete="off" {...register("gedung")} />
          </FormField>
          <FormField label="Lantai" htmlFor="lantai" galat={errors.lantai?.message}>
            <Input id="lantai" autoComplete="off" {...register("lantai")} />
          </FormField>
        </div>
        <FormField label="Ruangan" htmlFor="ruangan" galat={errors.ruangan?.message}>
          <Input id="ruangan" autoComplete="off" {...register("ruangan")} />
        </FormField>
        <FormField label="Keterangan lokasi" htmlFor="keterangan" galat={errors.keterangan?.message}>
          <Textarea id="keterangan" {...register("keterangan")} />
        </FormField>
      </FormDialog>
    </>
  );
}
