// @copy right
// @renwidjaya
// www.renwidjaya.my.id

"use server";

import { revalidatePath } from "next/cache";
import { skemaPengembalian, skemaPeminjamanBaru, skemaPeminjamanUbah } from "@/lib/validations/peminjaman";
import { bungkusAksi } from "@/server/actions/helper";
import { wajibIzin } from "@/server/permissions";
import * as layanan from "@/server/services/peminjaman.service";
import type { HasilAksi } from "@/types/aksi";

function segarkan(id?: number) {
  revalidatePath("/peminjaman");
  if (id) revalidatePath(`/peminjaman/${id}`);
  revalidatePath("/aset");
}

export async function buatPeminjamanAksi(input: unknown): Promise<HasilAksi<{ id: number }>> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("peminjaman.kelola");
    const id = await layanan.buatPeminjaman(skemaPeminjamanBaru.parse(input), aktor);
    segarkan();
    return { pesan: "Peminjaman disimpan sebagai Draft.", data: { id } };
  });
}

export async function ubahPeminjamanAksi(id: number, input: unknown): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("peminjaman.kelola");
    await layanan.ubahPeminjaman(id, skemaPeminjamanUbah.parse(input), aktor);
    segarkan(id);
    return { pesan: "Peminjaman berhasil diperbarui." };
  });
}

export async function kirimPeminjamanAksi(id: number): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("peminjaman.kelola");
    await layanan.kirimPeminjaman(id, aktor);
    segarkan(id);
    return { pesan: "Pengajuan dikirim ke Kepala Cabang." };
  });
}

export async function batalkanPeminjamanAksi(id: number): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("peminjaman.kelola");
    await layanan.batalkanPeminjaman(id, aktor);
    segarkan(id);
    return { pesan: "Peminjaman dibatalkan." };
  });
}

export async function hapusPeminjamanAksi(id: number): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("peminjaman.kelola");
    await layanan.hapusPeminjaman(id, aktor);
    segarkan(id);
    revalidatePath("/persetujuan");
    return { pesan: "Peminjaman dihapus dari daftar." };
  });
}

export async function catatPengembalianAksi(id: number, input: unknown): Promise<HasilAksi> {
  return bungkusAksi(async () => {
    const aktor = await wajibIzin("peminjaman.kelola");
    await layanan.catatPengembalian(id, skemaPengembalian.parse(input), aktor);
    segarkan(id);
    return { pesan: "Pengembalian aset dicatat." };
  });
}
