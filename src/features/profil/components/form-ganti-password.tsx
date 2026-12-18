// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import { FormField } from "@/components/shared/form-field";
import { tampilkanToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { skemaGantiPassword } from "@/lib/validations/profil";
import { gantiPasswordAksi } from "@/server/actions/profil.actions";

interface NilaiForm {
  passwordLama: string;
  passwordBaru: string;
  konfirmasi: string;
}

const KOSONG: NilaiForm = { passwordLama: "", passwordBaru: "", konfirmasi: "" };

export function FormGantiPassword({ username }: { username: string }) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NilaiForm>({ resolver: zodResolver(skemaGantiPassword) as unknown as Resolver<NilaiForm>, defaultValues: KOSONG });

  async function kirim(nilai: NilaiForm) {
    const hasil = await gantiPasswordAksi(nilai);
    if (hasil.sukses) {
      reset(KOSONG);
      tampilkanToast("sukses", hasil.pesan ?? "Tersimpan.");
      return;
    }
    for (const [bidang, pesan] of Object.entries(hasil.galat ?? {})) setError(bidang as keyof NilaiForm, { message: pesan });
    reset({ ...KOSONG, passwordLama: "" }, { keepErrors: true });
    tampilkanToast("bahaya", hasil.pesan);
  }

  return (
    <form onSubmit={handleSubmit(kirim)} noValidate className="max-w-md space-y-4">
      {/* Bidang tersembunyi agar pengelola kata sandi peramban tahu akun mana yang diganti. */}
      <input type="text" name="username" value={username} autoComplete="username" readOnly hidden />
      <FormField label="Kata sandi saat ini" htmlFor="passwordLama" galat={errors.passwordLama?.message} wajib>
        <Input id="passwordLama" type="password" autoComplete="current-password" aria-invalid={!!errors.passwordLama} {...register("passwordLama")} />
      </FormField>
      <FormField label="Kata sandi baru" htmlFor="passwordBaru" galat={errors.passwordBaru?.message} petunjuk="Minimal 10 karakter, mengandung huruf dan angka." wajib>
        <Input id="passwordBaru" type="password" autoComplete="new-password" aria-invalid={!!errors.passwordBaru} {...register("passwordBaru")} />
      </FormField>
      <FormField label="Ulangi kata sandi baru" htmlFor="konfirmasi" galat={errors.konfirmasi?.message} wajib>
        <Input id="konfirmasi" type="password" autoComplete="new-password" aria-invalid={!!errors.konfirmasi} {...register("konfirmasi")} />
      </FormField>
      <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto">
        {isSubmitting ? "Menyimpan..." : "Ganti Kata Sandi"}
      </Button>
    </form>
  );
}
