// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use server";

import { revalidatePath } from "next/cache";
import { skemaKategori } from "@/lib/validations/kategori";
import { bungkusAksi } from "@/server/actions/helper";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/kategori.service";
import type { HasilAksi } from "@/types/aksi";

export async function buatKategoriAksi(input: unknown): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("kategori.kelola");
    await layanan.buatKategori(skemaKategori.parse(input), aktor);
    revalidatePath("/kategori-aset");
    return { pesan: "Kategori berhasil ditambahkan." };
  });
}

export async function ubahKategoriAksi(id: number, input: unknown): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("kategori.kelola");
    await layanan.ubahKategori(id, skemaKategori.parse(input), aktor);
    revalidatePath("/kategori-aset");
    return { pesan: "Kategori berhasil diperbarui." };
  });
}

export async function hapusKategoriAksi(id: number): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("kategori.kelola");
    await layanan.hapusKategori(id, aktor);
    revalidatePath("/kategori-aset");
    return { pesan: "Kategori berhasil dihapus." };
  });
}
