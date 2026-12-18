// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { FormField } from "@/components/shared/form-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { tampilkanToast } from "@/components/shared/toast";
import { Button, varianTombol } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InputRupiah } from "@/components/ui/input-rupiah";
import { InputTanggal } from "@/components/ui/input-tanggal";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { OpsiKategori } from "@/features/kategori/types";
import { skemaAset } from "@/lib/validations/aset";
import { buatAsetAksi, ubahAsetAksi } from "@/server/actions/aset.actions";
import type { KondisiAset, StatusAset } from "@/types";

export interface NilaiFormAset {
  kodeAset: string;
  namaAset: string;
  idKategori: string;
  idLokasi: string;
  merek: string;
  model: string;
  nomorSeri: string;
  spesifikasi: string;
  kondisi: KondisiAset;
  keteranganKondisi: string;
  lokasi: string;
  penanggungJawab: string;
  tanggalPembelian: string;
  nilaiBeli: string;
  nilaiJual: string;
  masaAset: string;
  statusAset: "tersedia" | "nonaktif";
}

export const FORM_ASET_KOSONG: NilaiFormAset = {
  kodeAset: "",
  namaAset: "",
  idKategori: "",
  idLokasi: "",
  merek: "",
  model: "",
  nomorSeri: "",
  spesifikasi: "",
  kondisi: "layak",
  keteranganKondisi: "",
  lokasi: "",
  penanggungJawab: "",
  tanggalPembelian: "",
  nilaiBeli: "",
  nilaiJual: "",
  masaAset: "",
  statusAset: "tersedia",
};

interface FormAsetProps {
  /** Ada = mode ubah. */
  id?: number;
  nilaiAwal?: NilaiFormAset;
  kategori: OpsiKategori[];
  lokasi: { id: number; label: string }[];
  /** Status yang dikelola alur lain (dipinjam/pemeliharaan): ditampilkan, tidak dapat diubah di sini. */
  statusTerkunci?: StatusAset | null;
}

export function FormAset({ id, nilaiAwal, kategori, lokasi, statusTerkunci = null }: FormAsetProps) {
  const router = useRouter();
  const modeUbah = id !== undefined;
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<NilaiFormAset>({
    resolver: zodResolver(skemaAset) as unknown as Resolver<NilaiFormAset>,
    defaultValues: nilaiAwal ?? FORM_ASET_KOSONG,
  });
  const tidakLayak = useWatch({ control, name: "kondisi" }) === "tidak_layak";

  async function kirim(nilai: NilaiFormAset) {
    const hasil = modeUbah ? await ubahAsetAksi(id, nilai) : await buatAsetAksi(nilai);
    if (hasil.sukses) {
      tampilkanToast("sukses", hasil.pesan ?? "Tersimpan.");
      const tujuan = modeUbah ? id : (hasil.data as { id: number } | undefined)?.id;
      router.replace(tujuan ? `/aset/${tujuan}` : "/aset");
      router.refresh();
      return;
    }
    for (const [bidang, pesan] of Object.entries(hasil.galat ?? {})) setError(bidang as keyof NilaiFormAset, { message: pesan });
    tampilkanToast("bahaya", hasil.pesan);
  }

  const e = errors;
  return (
    <form onSubmit={handleSubmit(kirim)} noValidate className="max-w-4xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Identitas aset</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Kode aset" htmlFor="kodeAset" galat={e.kodeAset?.message} petunjuk="Unik. Contoh: LPT-2026-001" wajib>
            <Input id="kodeAset" autoComplete="off" aria-invalid={!!e.kodeAset} {...register("kodeAset")} />
          </FormField>
          <FormField label="Nama aset" htmlFor="namaAset" galat={e.namaAset?.message} wajib>
            <Input id="namaAset" autoComplete="off" aria-invalid={!!e.namaAset} {...register("namaAset")} />
          </FormField>
          <FormField label="Kategori" htmlFor="idKategori" galat={e.idKategori?.message} wajib>
            <Select id="idKategori" aria-invalid={!!e.idKategori} {...register("idKategori")}>
              <option value="">Pilih kategori</option>
              {kategori.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama} ({k.kode})
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Merek" htmlFor="merek" galat={e.merek?.message}>
            <Input id="merek" autoComplete="off" {...register("merek")} />
          </FormField>
          <FormField label="Model" htmlFor="model" galat={e.model?.message}>
            <Input id="model" autoComplete="off" {...register("model")} />
          </FormField>
          <FormField label="Nomor seri" htmlFor="nomorSeri" galat={e.nomorSeri?.message}>
            <Input id="nomorSeri" autoComplete="off" {...register("nomorSeri")} />
          </FormField>
          <div className="sm:col-span-2">
            <FormField label="Spesifikasi" htmlFor="spesifikasi" galat={e.spesifikasi?.message}>
              <Textarea id="spesifikasi" {...register("spesifikasi")} />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Kondisi dan status</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Kondisi fisik" htmlFor="kondisi" galat={e.kondisi?.message} wajib>
            <Select id="kondisi" {...register("kondisi")}>
              <option value="layak">Layak</option>
              <option value="tidak_layak">Tidak Layak</option>
            </Select>
          </FormField>
          <FormField
            label="Status operasional"
            htmlFor="statusAset"
            galat={e.statusAset?.message}
            petunjuk={statusTerkunci ? "Status ini dikelola oleh proses peminjaman/pemeliharaan." : undefined}
          >
            {statusTerkunci ? (
              <div className="flex h-10 items-center">
                <StatusBadge status={statusTerkunci} />
              </div>
            ) : (
              <Select id="statusAset" {...register("statusAset")}>
                <option value="tersedia">Tersedia</option>
                <option value="nonaktif">Nonaktif</option>
              </Select>
            )}
          </FormField>
          {tidakLayak ? (
            <div className="sm:col-span-2">
              <FormField label="Keterangan kondisi" htmlFor="keteranganKondisi" galat={e.keteranganKondisi?.message} petunjuk="Jelaskan alasan aset tidak layak." wajib>
                <Textarea id="keteranganKondisi" aria-invalid={!!e.keteranganKondisi} {...register("keteranganKondisi")} />
              </FormField>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lokasi dan penanggung jawab</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Lokasi (master)" htmlFor="idLokasi" galat={e.idLokasi?.message} petunjuk="Opsional. Kelola di menu Lokasi Aset.">
            <Select id="idLokasi" {...register("idLokasi")}>
              <option value="">Tidak dipilih</option>
              {lokasi.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Keterangan lokasi" htmlFor="lokasi" galat={e.lokasi?.message} petunjuk="Mis. Meja resepsionis lantai 1.">
            <Input id="lokasi" autoComplete="off" {...register("lokasi")} />
          </FormField>
          <FormField label="Penanggung jawab" htmlFor="penanggungJawab" galat={e.penanggungJawab?.message}>
            <Input id="penanggungJawab" autoComplete="off" {...register("penanggungJawab")} />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Nilai dan masa pakai</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Tanggal pembelian" htmlFor="tanggalPembelian" galat={e.tanggalPembelian?.message}>
            <InputTanggal id="tanggalPembelian" {...register("tanggalPembelian")} />
          </FormField>
          <FormField label="Masa aset (bulan)" htmlFor="masaAset" galat={e.masaAset?.message} petunjuk="Jangka pemakaian, mis. 36 untuk 3 tahun.">
            <Input id="masaAset" type="number" min={1} step={1} inputMode="numeric" {...register("masaAset")} />
          </FormField>
          <FormField label="Nilai beli (Rp)" htmlFor="nilaiBeli" galat={e.nilaiBeli?.message}>
            <InputRupiah id="nilaiBeli" {...register("nilaiBeli")} />
          </FormField>
          <FormField label="Estimasi nilai jual (Rp)" htmlFor="nilaiJual" galat={e.nilaiJual?.message}>
            <InputRupiah id="nilaiJual" {...register("nilaiJual")} />
          </FormField>
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href={modeUbah ? `/aset/${id}` : "/aset"} className={varianTombol({ varian: "garis" })}>
          Batal
        </Link>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Menyimpan..." : "Simpan"}
        </Button>
      </div>
    </form>
  );
}
