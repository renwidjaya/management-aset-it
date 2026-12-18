// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use server";

import { revalidatePath } from "next/cache";
import { skemaPenugasan } from "@/lib/validations/penugasan";
import { bungkusAksi } from "@/server/actions/helper";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/penugasan.service";
import type { HasilAksi } from "@/types/aksi";

export async function tugaskanAsetAksi(idAset: number, input: unknown): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("penugasan.kelola");
    await layanan.tugaskanAset(idAset, skemaPenugasan.parse(input), aktor);
    revalidatePath("/aset");
    revalidatePath(`/aset/${idAset}`);
    return { pesan: "Penanggung jawab diperbarui." };
  });
}
