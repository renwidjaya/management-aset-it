// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { AsetDetailDto, FilterAset, RiwayatDto } from "@/features/aset/types";
import { denganTransaksi, type Pelaksana } from "@/lib/db";
import { KonflikError, TidakDitemukanError, ValidasiError } from "@/lib/utils/errors";
import { adalahDuplikat, adalahRujukanTidakAda } from "@/lib/utils/sql";
import type { InputAset } from "@/lib/validations/aset";
import * as repo from "@/server/repositories/aset.repository";
import * as riwayat from "@/server/repositories/riwayat.repository";
import { cuplikan, hitungPerubahan, keInputAset, normalisasiInput } from "@/server/services/aset.diff";
import type { PenggunaSesi } from "@/types";

const PESAN_KODE = "Kode aset sudah dipakai (termasuk oleh aset yang sudah dihapus).";

export const daftarAset = (filter: FilterAset) => repo.daftarAset(filter);
export const daftarRiwayatAset = (id: number, batas?: number): Promise<RiwayatDto[]> => riwayat.daftarRiwayatAset(id, batas);

export async function ambilAset(id: number): Promise<AsetDetailDto> {
  const a = await repo.ambilAset(id);
  if (!a) throw new TidakDitemukanError("Aset tidak ditemukan.");
  return a;
}

async function pastikanReferensi(input: InputAset, tx: Pelaksana): Promise<void> {
  if (!(await repo.kategoriAda(input.idKategori, tx))) throw new ValidasiError("Kategori yang dipilih tidak ditemukan.");
  if (input.idLokasi !== null && !(await repo.lokasiAda(input.idLokasi, tx))) {
    throw new ValidasiError("Lokasi yang dipilih tidak ditemukan.");
  }
}

function petakanErrorDb(error: unknown): never {
  if (adalahDuplikat(error)) throw new KonflikError(PESAN_KODE);
  if (adalahRujukanTidakAda(error)) throw new ValidasiError("Kategori atau lokasi yang dipilih tidak ditemukan.");
  throw error;
}

export async function buatAset(masuk: InputAset, aktor: PenggunaSesi): Promise<number> {
  const input = normalisasiInput(masuk);
  try {
    return await denganTransaksi(async (tx) => {
      await pastikanReferensi(input, tx);
      const id = await repo.tambahAset({ ...input, idPengguna: aktor.id }, tx);
      await riwayat.tambahRiwayat({ idAset: id, idPengguna: aktor.id, jenis: "aset_dibuat", dataBaru: cuplikan(input) }, tx);
      return id;
    });
  } catch (error) {
    return petakanErrorDb(error);
  }
}

/**
 * Status `dipinjam` dan `pemeliharaan` dikelola oleh alur peminjaman/pemeliharaan,
 * jadi form ini tidak dapat mengubahnya; kiriman statusAset diabaikan pada kondisi itu.
 */
export async function ubahAset(id: number, masuk: InputAset, aktor: PenggunaSesi): Promise<{ berubah: boolean }> {
  try {
    return await denganTransaksi(async (tx) => {
      const lama = await repo.ambilAset(id, tx, true);
      if (!lama) throw new TidakDitemukanError("Aset tidak ditemukan.");

      const bisaUbahStatus = lama.status === "tersedia" || lama.status === "nonaktif";
      const input = normalisasiInput({ ...masuk, statusAset: bisaUbahStatus ? masuk.statusAset : keInputAset(lama).statusAset });
      await pastikanReferensi(input, tx);

      const perubahan = hitungPerubahan(keInputAset(lama), input);
      if (!perubahan) return { berubah: false };

      // statusAset pada input hanya relevan bila status saat ini boleh diubah dari form
      await repo.ubahAset(id, bisaUbahStatus ? input : { ...input, statusAset: lama.status as "tersedia" | "nonaktif" }, tx);
      await riwayat.tambahRiwayat(
        { idAset: id, idPengguna: aktor.id, jenis: "aset_diubah", dataLama: perubahan.dataLama, dataBaru: perubahan.dataBaru },
        tx,
      );
      return { berubah: true };
    });
  } catch (error) {
    return petakanErrorDb(error);
  }
}

export async function hapusAset(id: number, aktor: PenggunaSesi): Promise<void> {
  await denganTransaksi(async (tx) => {
    const lama = await repo.ambilAset(id, tx, true);
    if (!lama) throw new TidakDitemukanError("Aset tidak ditemukan.");
    if (lama.status === "dipinjam") throw new KonflikError("Aset sedang dipinjam dan tidak dapat dihapus.");
    if ((await repo.hitungTransaksiAktif(id, tx)) > 0) {
      throw new KonflikError("Aset masih memiliki pengajuan atau peminjaman yang belum selesai.");
    }
    if (lama.status === "pemeliharaan" || (await repo.hitungPemeliharaanAktif(id, tx)) > 0) {
      throw new KonflikError("Aset sedang dalam pemeliharaan dan tidak dapat dihapus.");
    }
    await repo.hapusLunakAset(id, tx);
    await riwayat.tambahRiwayat({ idAset: id, idPengguna: aktor.id, jenis: "aset_dihapus", dataLama: cuplikan(keInputAset(lama)) }, tx);
  });
}
