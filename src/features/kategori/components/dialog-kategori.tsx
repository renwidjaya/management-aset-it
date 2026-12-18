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
import type { KategoriDto } from "@/features/kategori/types";
import { skemaKategori } from "@/lib/validations/kategori";
import { buatKategoriAksi, ubahKategoriAksi } from "@/server/actions/kategori.actions";

interface NilaiForm {
  kode: string;
  nama: string;
  keterangan: string;
}

const KOSONG: NilaiForm = { kode: "", nama: "", keterangan: "" };

export function DialogKategori({ kategori }: { kategori?: KategoriDto }) {
  const router = useRouter();
  const [terbuka, setTerbuka] = useState(false);
  const modeUbah = !!kategori;
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NilaiForm>({ resolver: zodResolver(skemaKategori) as unknown as Resolver<NilaiForm>, defaultValues: KOSONG });

  function buka() {
    reset(kategori ? { kode: kategori.kode, nama: kategori.nama, keterangan: kategori.keterangan ?? "" } : KOSONG);
    setTerbuka(true);
  }

  async function kirim(nilai: NilaiForm) {
    const hasil = kategori ? await ubahKategoriAksi(kategori.id, nilai) : await buatKategoriAksi(nilai);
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
        <Button varian="hantu" ukuran="ikon" onClick={buka} aria-label={`Ubah ${kategori.nama}`} title="Ubah">
          <Pencil className="h-4 w-4" />
        </Button>
      ) : (
        <Button onClick={buka}>
          <Plus className="h-4 w-4" /> Tambah Kategori
        </Button>
      )}
      <FormDialog
        terbuka={terbuka}
        onTutup={() => setTerbuka(false)}
        onSubmit={handleSubmit(kirim)}
        judul={modeUbah ? "Ubah Kategori" : "Tambah Kategori"}
        menyimpan={isSubmitting}
      >
        <FormField label="Kode kategori" htmlFor="kode" galat={errors.kode?.message} petunjuk="Contoh: LPT, PRN. Otomatis huruf besar." wajib>
          <Input id="kode" autoComplete="off" aria-invalid={!!errors.kode} {...register("kode")} />
        </FormField>
        <FormField label="Nama kategori" htmlFor="nama" galat={errors.nama?.message} wajib>
          <Input id="nama" autoComplete="off" aria-invalid={!!errors.nama} {...register("nama")} />
        </FormField>
        <FormField label="Keterangan" htmlFor="keterangan" galat={errors.keterangan?.message}>
          <Textarea id="keterangan" {...register("keterangan")} />
        </FormField>
      </FormDialog>
    </>
  );
}
