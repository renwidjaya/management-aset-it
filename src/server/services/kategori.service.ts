// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { FilterKategori, KategoriDto } from "@/features/kategori/types";
import { denganTransaksi } from "@/lib/db";
import { KonflikError, TidakDitemukanError } from "@/lib/utils/errors";
import { adalahDuplikat, adalahMasihDirujuk } from "@/lib/utils/sql";
import type { InputKategori } from "@/lib/validations/kategori";
import { catatAudit } from "@/server/repositories/audit.repository";
import * as repo from "@/server/repositories/kategori.repository";
import type { PenggunaSesi } from "@/types";

const PESAN_KODE = "Kode kategori sudah dipakai kategori lain.";

export const daftarKategori = (filter: FilterKategori) => repo.daftarKategori(filter);
export const opsiKategori = () => repo.opsiKategori();

export async function ambilKategori(id: number): Promise<KategoriDto> {
  const k = await repo.ambilKategori(id);
  if (!k) throw new TidakDitemukanError("Kategori tidak ditemukan.");
  return k;
}

export async function buatKategori(input: InputKategori, aktor: PenggunaSesi): Promise<number> {
  try {
    return await denganTransaksi(async (tx) => {
      const id = await repo.tambahKategori(input, tx);
      await catatAudit(
        { idPengguna: aktor.id, aksi: "kategori_dibuat", entitas: "kategori_aset", idEntitas: String(id), detail: { kode: input.kode, nama: input.nama } },
        tx,
      );
      return id;
    });
  } catch (error) {
    if (adalahDuplikat(error)) throw new KonflikError(PESAN_KODE);
    throw error;
  }
}

export async function ubahKategori(id: number, input: InputKategori, aktor: PenggunaSesi): Promise<void> {
  try {
    await denganTransaksi(async (tx) => {
      const lama = await repo.ambilKategori(id, tx, true);
      if (!lama) throw new TidakDitemukanError("Kategori tidak ditemukan.");
      await repo.ubahKategori(id, input, tx);
      await catatAudit(
        {
          idPengguna: aktor.id,
          aksi: "kategori_diubah",
          entitas: "kategori_aset",
          idEntitas: String(id),
          detail: { kodeLama: lama.kode, kodeBaru: input.kode, namaLama: lama.nama, namaBaru: input.nama },
        },
        tx,
      );
    });
  } catch (error) {
    if (adalahDuplikat(error)) throw new KonflikError(PESAN_KODE);
    throw error;
  }
}

export async function hapusKategori(id: number, aktor: PenggunaSesi): Promise<void> {
  try {
    await denganTransaksi(async (tx) => {
      const lama = await repo.ambilKategori(id, tx, true);
      if (!lama) throw new TidakDitemukanError("Kategori tidak ditemukan.");
      const dipakai = await repo.hitungSemuaAsetKategori(id, tx);
      if (dipakai > 0) throw new KonflikError(`Kategori masih dipakai oleh ${dipakai} aset dan tidak dapat dihapus.`);
      await repo.hapusKategori(id, tx);
      await catatAudit(
        { idPengguna: aktor.id, aksi: "kategori_dihapus", entitas: "kategori_aset", idEntitas: String(id), detail: { kode: lama.kode, nama: lama.nama } },
        tx,
      );
    });
  } catch (error) {
    if (adalahMasihDirujuk(error)) throw new KonflikError("Kategori masih dipakai dan tidak dapat dihapus.");
    throw error;
  }
}
