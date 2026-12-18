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
import { Input, Select, Textarea } from "@/components/ui/input";
import { skemaPeminjamanBaru, skemaPeminjamanUbah } from "@/lib/validations/peminjaman";
import { buatPeminjamanAksi, ubahPeminjamanAksi } from "@/server/actions/peminjaman.actions";

export interface NilaiFormPeminjaman {
  idAset: string;
  namaPeminjam: string;
  tujuan: string;
  tanggalPinjam: string;
  tanggalRencanaKembali: string;
}

interface Props {
  /** Ada = mode ubah (aset tidak dapat diganti). */
  id?: number;
  nilaiAwal?: NilaiFormPeminjaman;
  /** Aset yang tersedia dan layak (mode baru). */
  asetTersedia?: { id: number; label: string }[];
  /** Mode ubah: aset yang dipinjam, hanya ditampilkan. */
  labelAset?: string;
}

export function FormPeminjaman({ id, nilaiAwal, asetTersedia = [], labelAset }: Props) {
  const router = useRouter();
  const modeUbah = id !== undefined;
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NilaiFormPeminjaman>({
    resolver: zodResolver(modeUbah ? skemaPeminjamanUbah : skemaPeminjamanBaru) as unknown as Resolver<NilaiFormPeminjaman>,
    defaultValues: nilaiAwal ?? { idAset: "", namaPeminjam: "", tujuan: "", tanggalPinjam: "", tanggalRencanaKembali: "" },
  });

  async function kirim(nilai: NilaiFormPeminjaman) {
    const hasil = modeUbah ? await ubahPeminjamanAksi(id, nilai) : await buatPeminjamanAksi(nilai);
    if (hasil.sukses) {
      tampilkanToast("sukses", hasil.pesan ?? "Tersimpan.");
      const tujuan = modeUbah ? id : (hasil.data as { id: number } | undefined)?.id;
      router.replace(tujuan ? `/peminjaman/${tujuan}` : "/peminjaman");
      router.refresh();
      return;
    }
    for (const [bidang, pesan] of Object.entries(hasil.galat ?? {})) setError(bidang as keyof NilaiFormPeminjaman, { message: pesan });
    tampilkanToast("bahaya", hasil.pesan);
  }

  return (
    <form onSubmit={handleSubmit(kirim)} noValidate className="max-w-3xl space-y-6">
      <Card>
        <CardContent className="grid grid-cols-1 gap-4 pt-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            {modeUbah ? (
              <FormField label="Aset" htmlFor="aset-tetap">
                <p id="aset-tetap" className="flex h-10 items-center text-sm">
                  {labelAset}
                </p>
              </FormField>
            ) : (
              <FormField label="Aset" htmlFor="idAset" galat={errors.idAset?.message} petunjuk="Hanya aset berstatus Tersedia dan berkondisi Layak." wajib>
                <Select id="idAset" aria-invalid={!!errors.idAset} {...register("idAset")}>
                  <option value="">Pilih aset</option>
                  {asetTersedia.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}
          </div>
          <div className="sm:col-span-2">
            <FormField label="Nama peminjam" htmlFor="namaPeminjam" galat={errors.namaPeminjam?.message} wajib>
              <Input id="namaPeminjam" autoComplete="off" aria-invalid={!!errors.namaPeminjam} {...register("namaPeminjam")} />
            </FormField>
          </div>
          <div className="sm:col-span-2">
            <FormField label="Tujuan peminjaman" htmlFor="tujuan" galat={errors.tujuan?.message} wajib>
              <Textarea id="tujuan" aria-invalid={!!errors.tujuan} {...register("tujuan")} />
            </FormField>
          </div>
          <FormField label="Tanggal pinjam" htmlFor="tanggalPinjam" galat={errors.tanggalPinjam?.message} wajib>
            <InputTanggal id="tanggalPinjam" aria-invalid={!!errors.tanggalPinjam} {...register("tanggalPinjam")} />
          </FormField>
          <FormField label="Rencana kembali" htmlFor="tanggalRencanaKembali" galat={errors.tanggalRencanaKembali?.message} wajib>
            <InputTanggal id="tanggalRencanaKembali" aria-invalid={!!errors.tanggalRencanaKembali} {...register("tanggalRencanaKembali")} />
          </FormField>
        </CardContent>
      </Card>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href={modeUbah ? `/peminjaman/${id}` : "/peminjaman"} className={varianTombol({ varian: "garis" })}>
          Batal
        </Link>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Menyimpan..." : modeUbah ? "Simpan" : "Simpan sebagai Draft"}
        </Button>
      </div>
    </form>
  );
}
