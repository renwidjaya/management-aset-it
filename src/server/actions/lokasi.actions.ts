// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use server";

import { revalidatePath } from "next/cache";
import { skemaLokasi } from "@/lib/validations/lokasi";
import { bungkusAksi } from "@/server/actions/helper";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/lokasi.service";
import type { HasilAksi } from "@/types/aksi";

export async function buatLokasiAksi(input: unknown): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("lokasi.kelola");
    await layanan.buatLokasi(skemaLokasi.parse(input), aktor);
    revalidatePath("/lokasi-aset");
    return { pesan: "Lokasi berhasil ditambahkan." };
  });
}

export async function ubahLokasiAksi(id: number, input: unknown): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("lokasi.kelola");
    await layanan.ubahLokasi(id, skemaLokasi.parse(input), aktor);
    revalidatePath("/lokasi-aset");
    return { pesan: "Lokasi berhasil diperbarui." };
  });
}

export async function hapusLokasiAksi(id: number): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("lokasi.kelola");
    await layanan.hapusLokasi(id, aktor);
    revalidatePath("/lokasi-aset");
    return { pesan: "Lokasi berhasil dihapus." };
  });
}
