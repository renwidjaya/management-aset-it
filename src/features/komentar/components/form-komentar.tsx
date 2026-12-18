// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { tampilkanToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { skemaKomentar } from "@/lib/validations/persetujuan";
import { tambahKomentarAsetAksi, tambahKomentarPeminjamanAksi } from "@/server/actions/persetujuan.actions";

interface NilaiForm {
  isi: string;
}

export function FormKomentar({ target, id }: { target: "aset" | "peminjaman"; id: number }) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NilaiForm>({ resolver: zodResolver(skemaKomentar) as unknown as Resolver<NilaiForm>, defaultValues: { isi: "" } });

  async function kirim(nilai: NilaiForm) {
    const hasil = target === "aset" ? await tambahKomentarAsetAksi(id, nilai) : await tambahKomentarPeminjamanAksi(id, nilai);
    if (hasil.sukses) {
      reset();
      tampilkanToast("sukses", hasil.pesan ?? "Komentar ditambahkan.");
      router.refresh();
      return;
    }
    for (const [bidang, pesan] of Object.entries(hasil.galat ?? {})) setError(bidang as keyof NilaiForm, { message: pesan });
    tampilkanToast("bahaya", hasil.pesan);
  }

  return (
    <form onSubmit={handleSubmit(kirim)} noValidate className="space-y-2 border-t border-border px-5 py-4">
      <label htmlFor={`komentar-${target}`} className="sr-only">
        Tulis komentar
      </label>
      <Textarea id={`komentar-${target}`} placeholder="Tulis komentar..." aria-invalid={!!errors.isi} {...register("isi")} />
      {errors.isi ? (
        <p role="alert" className="text-xs text-danger">
          {errors.isi.message}
        </p>
      ) : null}
      <div className="flex justify-end">
        <Button type="submit" ukuran="sm" disabled={isSubmitting}>
          {isSubmitting ? "Mengirim..." : "Kirim Komentar"}
        </Button>
      </div>
    </form>
  );
}
