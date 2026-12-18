// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import { denganTransaksi } from "@/lib/db";
import { KonflikError, TidakDitemukanError } from "@/lib/utils/errors";
import type { InputPenugasan } from "@/lib/validations/penugasan";
import { catatAudit } from "@/server/repositories/audit.repository";
import * as asetRepo from "@/server/repositories/aset.repository";
import * as riwayat from "@/server/repositories/riwayat.repository";
import type { PenggunaSesi } from "@/types";

/** FR-08: mencatat penanggung jawab baru; riwayat penugasan disimpan di riwayat_aset (append-only). */
export async function tugaskanAset(idAset: number, input: InputPenugasan, aktor: PenggunaSesi): Promise<void> {
  await denganTransaksi(async (tx) => {
    const aset = await asetRepo.ambilAset(idAset, tx, true);
    if (!aset) throw new TidakDitemukanError("Aset tidak ditemukan.");
    if (aset.status === "nonaktif") throw new KonflikError("Aset nonaktif tidak dapat ditugaskan.");
    if (aset.penanggungJawab === input.penanggungJawab) throw new KonflikError("Penanggung jawab tidak berubah.");
    await asetRepo.ubahPenanggungJawab(idAset, input.penanggungJawab, tx);
    await riwayat.tambahRiwayat(
      {
        idAset,
        idPengguna: aktor.id,
        jenis: "penugasan",
        dataLama: { penanggungJawab: aset.penanggungJawab },
        dataBaru: { penanggungJawab: input.penanggungJawab, ...(input.catatan ? { catatan: input.catatan } : {}) },
      },
      tx,
    );
    await catatAudit({ idPengguna: aktor.id, aksi: "aset_ditugaskan", entitas: "aset", idEntitas: String(idAset) }, tx);
  });
}
