// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use server";

import { revalidatePath } from "next/cache";
import { skemaKeputusan, skemaKomentar } from "@/lib/validations/persetujuan";
import { bungkusAksi } from "@/server/actions/helper";
import { wajibIzin } from "@/server/permissions";
import * as komentar from "@/server/services/komentar.service";
import * as layanan from "@/server/services/persetujuan.service";
import type { HasilAksi } from "@/types/aksi";

export async function putuskanPeminjamanAksi(idPeminjaman: number, input: unknown): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("persetujuan.putuskan");
    const data = skemaKeputusan.parse(input);
    await layanan.putuskanPeminjaman(idPeminjaman, data, aktor);
    revalidatePath("/persetujuan");
    revalidatePath("/peminjaman");
    revalidatePath(`/peminjaman/${idPeminjaman}`);
    revalidatePath("/aset");
    return { pesan: layanan.pesanKeputusan(data.keputusan) };
  });
}

export async function hapusRiwayatKeputusanAksi(idPersetujuan: number): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("persetujuan.hapusRiwayat");
    await layanan.hapusKeputusanDariDaftar(idPersetujuan, aktor);
    revalidatePath("/persetujuan");
    return { pesan: "Riwayat keputusan dihapus dari daftar." };
  });
}

export async function tambahKomentarAsetAksi(idAset: number, input: unknown): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("komentar.tulis");
    await komentar.tambahKomentarAset(idAset, skemaKomentar.parse(input), aktor);
    revalidatePath(`/aset/${idAset}`);
    return { pesan: "Komentar ditambahkan." };
  });
}

export async function tambahKomentarPeminjamanAksi(idPeminjaman: number, input: unknown): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("komentar.tulis");
    await komentar.tambahKomentarPeminjaman(idPeminjaman, skemaKomentar.parse(input), aktor);
    revalidatePath(`/peminjaman/${idPeminjaman}`);
    return { pesan: "Komentar ditambahkan." };
  });
}
