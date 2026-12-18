// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { FilterLokasi, LokasiDto } from "@/features/lokasi/types";
import { denganTransaksi } from "@/lib/db";
import { KonflikError, TidakDitemukanError } from "@/lib/utils/errors";
import { adalahMasihDirujuk } from "@/lib/utils/sql";
import type { InputLokasi } from "@/lib/validations/lokasi";
import { catatAudit } from "@/server/repositories/audit.repository";
import * as repo from "@/server/repositories/lokasi.repository";
import type { PenggunaSesi } from "@/types";

export const daftarLokasi = (filter: FilterLokasi) => repo.daftarLokasi(filter);
export const semuaLokasi = () => repo.semuaLokasi();

export async function ambilLokasi(id: number): Promise<LokasiDto> {
  const l = await repo.ambilLokasi(id);
  if (!l) throw new TidakDitemukanError("Lokasi tidak ditemukan.");
  return l;
}

export async function buatLokasi(input: InputLokasi, aktor: PenggunaSesi): Promise<number> {
  return denganTransaksi(async (tx) => {
    const id = await repo.tambahLokasi(input, tx);
    await catatAudit(
      { idPengguna: aktor.id, aksi: "lokasi_dibuat", entitas: "lokasi_aset", idEntitas: String(id), detail: { cabang: input.cabang, ruangan: input.ruangan } },
      tx,
    );
    return id;
  });
}

export async function ubahLokasi(id: number, input: InputLokasi, aktor: PenggunaSesi): Promise<void> {
  await denganTransaksi(async (tx) => {
    const lama = await repo.ambilLokasi(id, tx, true);
    if (!lama) throw new TidakDitemukanError("Lokasi tidak ditemukan.");
    await repo.ubahLokasi(id, input, tx);
    await catatAudit({ idPengguna: aktor.id, aksi: "lokasi_diubah", entitas: "lokasi_aset", idEntitas: String(id), detail: { cabangLama: lama.cabang, cabangBaru: input.cabang } }, tx);
  });
}

export async function hapusLokasi(id: number, aktor: PenggunaSesi): Promise<void> {
  try {
    await denganTransaksi(async (tx) => {
      const lama = await repo.ambilLokasi(id, tx, true);
      if (!lama) throw new TidakDitemukanError("Lokasi tidak ditemukan.");
      const dipakai = await repo.hitungSemuaAsetLokasi(id, tx);
      if (dipakai > 0) throw new KonflikError(`Lokasi masih dipakai oleh ${dipakai} aset dan tidak dapat dihapus.`);
      await repo.hapusLokasi(id, tx);
      await catatAudit({ idPengguna: aktor.id, aksi: "lokasi_dihapus", entitas: "lokasi_aset", idEntitas: String(id), detail: { cabang: lama.cabang } }, tx);
    });
  } catch (error) {
    if (adalahMasihDirujuk(error)) throw new KonflikError("Lokasi masih dipakai dan tidak dapat dihapus.");
    throw error;
  }
}
