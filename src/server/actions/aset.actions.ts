// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use server";

import { revalidatePath } from "next/cache";
import { skemaAset } from "@/lib/validations/aset";
import { bungkusAksi } from "@/server/actions/helper";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/aset.service";
import type { HasilAksi } from "@/types/aksi";

export async function buatAsetAksi(input: unknown): Promise<HasilAksi<{ id: number }>> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("aset.kelola");
    const id = await layanan.buatAset(skemaAset.parse(input), aktor);
    revalidatePath("/aset");
    return { pesan: "Aset berhasil ditambahkan.", data: { id } };
  });
}

export async function ubahAsetAksi(id: number, input: unknown): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("aset.kelola");
    const { berubah } = await layanan.ubahAset(id, skemaAset.parse(input), aktor);
    revalidatePath("/aset");
    revalidatePath(`/aset/${id}`);
    return { pesan: berubah ? "Aset berhasil diperbarui." : "Tidak ada perubahan data." };
  });
}

export async function hapusAsetAksi(id: number): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("aset.kelola");
    await layanan.hapusAset(id, aktor);
    revalidatePath("/aset");
    return { pesan: "Aset berhasil dihapus." };
  });
}
