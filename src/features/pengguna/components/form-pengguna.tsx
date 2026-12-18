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
import { Input, Select } from "@/components/ui/input";
import { skemaPenggunaBaru, skemaPenggunaUbah } from "@/lib/validations/pengguna";
import { buatPenggunaAksi, ubahPenggunaAksi } from "@/server/actions/pengguna.actions";
import type { Peran } from "@/types";

interface NilaiForm {
  nama: string;
  username: string;
  password: string;
  peran: Peran;
  aktif: boolean;
}

interface FormPenggunaProps {
  /** Bila `id` ada = mode ubah. */
  id?: number;
  nilaiAwal?: Omit<NilaiForm, "password">;
  /** Akun sendiri: peran dan status aktif tidak boleh diubah. */
  akunSendiri?: boolean;
}

export function FormPengguna({ id, nilaiAwal, akunSendiri = false }: FormPenggunaProps) {
  const router = useRouter();
  const modeUbah = id !== undefined;
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NilaiForm>({
    resolver: zodResolver(modeUbah ? skemaPenggunaUbah : skemaPenggunaBaru) as unknown as Resolver<NilaiForm>,
    defaultValues: { nama: "", username: "", password: "", peran: "admin", aktif: true, ...nilaiAwal },
  });

  async function kirim(nilai: NilaiForm) {
    const hasil = modeUbah ? await ubahPenggunaAksi(id, nilai) : await buatPenggunaAksi(nilai);
    if (hasil.sukses) {
      tampilkanToast("sukses", hasil.pesan ?? "Tersimpan.");
      router.replace("/pengguna");
      router.refresh();
      return;
    }
    for (const [bidang, pesan] of Object.entries(hasil.galat ?? {})) setError(bidang as keyof NilaiForm, { message: pesan });
    tampilkanToast("bahaya", hasil.pesan);
  }

  return (
    <Card className="max-w-2xl">
      <CardContent>
        <form onSubmit={handleSubmit(kirim)} noValidate className="space-y-4">
          <FormField label="Nama lengkap" htmlFor="nama" galat={errors.nama?.message} wajib>
            <Input id="nama" autoComplete="off" aria-invalid={!!errors.nama} {...register("nama")} />
          </FormField>
          <FormField label="Username" htmlFor="username" galat={errors.username?.message} wajib>
            <Input id="username" autoComplete="off" aria-invalid={!!errors.username} {...register("username")} />
          </FormField>
          <FormField
            label={modeUbah ? "Password baru" : "Password"}
            htmlFor="password"
            galat={errors.password?.message}
            petunjuk={modeUbah ? "Kosongkan jika tidak ingin mengganti password." : "Minimal 10 karakter, mengandung huruf dan angka."}
            wajib={!modeUbah}
          >
            <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register("password")} />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Peran"
              htmlFor="peran"
              galat={errors.peran?.message}
              petunjuk={akunSendiri ? "Peran akun sendiri tidak dapat diubah." : undefined}
              wajib
            >
              <Select id="peran" disabled={akunSendiri} {...register("peran")}>
                <option value="admin">Admin</option>
                <option value="kepala_cabang">Kepala Cabang</option>
              </Select>
            </FormField>
            <FormField label="Status akun" htmlFor="aktif" petunjuk={akunSendiri ? "Akun sendiri tidak dapat dinonaktifkan." : undefined}>
              <label className="flex h-10 items-center gap-2 text-sm">
                <input id="aktif" type="checkbox" disabled={akunSendiri} className="h-4 w-4 accent-primary" {...register("aktif")} />
                Akun aktif
              </label>
            </FormField>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end border-t border-border pt-4">
            <Link href="/pengguna" className={varianTombol({ varian: "garis" })}>
              Batal
            </Link>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
