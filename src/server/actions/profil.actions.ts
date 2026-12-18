// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use server";

import { skemaGantiPassword } from "@/lib/validations/profil";
import { bungkusAksi } from "@/server/actions/helper";
import { wajibIzin } from "@/server/permissions";
import { gantiPasswordSendiri } from "@/server/services/profil.service";
import type { HasilAksi } from "@/types/aksi";

export async function gantiPasswordAksi(input: unknown): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("pengaturan.profil");
    await gantiPasswordSendiri(aktor, skemaGantiPassword.parse(input));
    return { pesan: "Kata sandi berhasil diganti." };
  });
}
