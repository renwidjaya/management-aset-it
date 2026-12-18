// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use server";

import { revalidatePath } from "next/cache";
import { skemaLaporPemeliharaan, skemaSelesaiPemeliharaan } from "@/lib/validations/pemeliharaan";
import { bungkusAksi } from "@/server/actions/helper";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/pemeliharaan.service";
import type { HasilAksi } from "@/types/aksi";

function segarkan(id?: number) {
  revalidatePath("/pemeliharaan");
  if (id) revalidatePath(`/pemeliharaan/${id}`);
  revalidatePath("/aset");
}

export async function laporPemeliharaanAksi(input: unknown): Promise<HasilAksi<{ id: number }>> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("pemeliharaan.kelola");
    const id = await layanan.laporPemeliharaan(skemaLaporPemeliharaan.parse(input), aktor);
    segarkan();
    return { pesan: "Laporan pemeliharaan dibuat. Status aset menjadi Pemeliharaan.", data: { id } };
  });
}

export async function prosesPemeliharaanAksi(id: number): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("pemeliharaan.kelola");
    await layanan.prosesPemeliharaan(id, aktor);
    segarkan(id);
    return { pesan: "Pemeliharaan sedang diproses." };
  });
}

export async function selesaikanPemeliharaanAksi(id: number, input: unknown): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("pemeliharaan.kelola");
    await layanan.selesaikanPemeliharaan(id, skemaSelesaiPemeliharaan.parse(input), aktor);
    segarkan(id);
    return { pesan: "Pemeliharaan selesai. Aset kembali tersedia." };
  });
}

export async function batalkanPemeliharaanAksi(id: number): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("pemeliharaan.kelola");
    await layanan.batalkanPemeliharaan(id, aktor);
    segarkan(id);
    return { pesan: "Pemeliharaan dibatalkan. Aset kembali tersedia." };
  });
}
