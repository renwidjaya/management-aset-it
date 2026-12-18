// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use server";

import { revalidatePath } from "next/cache";
import { skemaPenggunaBaru, skemaPenggunaUbah } from "@/lib/validations/pengguna";
import { wajibIzin } from "@/server/permissions";
import { bungkusAksi } from "@/server/actions/helper";
import * as layanan from "@/server/services/pengguna.service";
import type { HasilAksi } from "@/types/aksi";

export async function buatPenggunaAksi(input: unknown): Promise<HasilAksi<{ id: number }>> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("pengguna.kelola");
    const data = skemaPenggunaBaru.parse(input);
    const id = await layanan.buatPengguna(data, aktor);
    revalidatePath("/pengguna");
    return { pesan: "Pengguna berhasil dibuat.", data: { id } };
  });
}

export async function ubahPenggunaAksi(id: number, input: unknown): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("pengguna.kelola");
    const data = skemaPenggunaUbah.parse(input);
    await layanan.ubahPengguna(id, data, aktor);
    revalidatePath("/pengguna");
    return { pesan: "Pengguna berhasil diperbarui." };
  });
}

export async function hapusPenggunaAksi(id: number): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("pengguna.kelola");
    await layanan.hapusPengguna(id, aktor);
    revalidatePath("/pengguna");
    return { pesan: "Pengguna berhasil dihapus." };
  });
}
