// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { KomentarDto } from "@/features/persetujuan/types";
import { denganTransaksi } from "@/lib/db";
import { TidakDitemukanError } from "@/lib/utils/errors";
import type { InputKomentar } from "@/lib/validations/persetujuan";
import { catatAudit } from "@/server/repositories/audit.repository";
import * as asetRepo from "@/server/repositories/aset.repository";
import * as repo from "@/server/repositories/komentar.repository";
import * as peminjamanRepo from "@/server/repositories/peminjaman.repository";
import type { PenggunaSesi } from "@/types";

export const daftarKomentarAset = (id: number): Promise<KomentarDto[]> => repo.daftarKomentarAset(id);
export const daftarKomentarPeminjaman = (id: number): Promise<KomentarDto[]> => repo.daftarKomentarPeminjaman(id);

/** Komentar tidak dapat diubah atau dihapus (BR-11); hanya ditambahkan. */
export async function tambahKomentarAset(idAset: number, input: InputKomentar, aktor: PenggunaSesi): Promise<number> {
  return denganTransaksi(async (tx) => {
    if (!(await asetRepo.ambilAset(idAset, tx))) throw new TidakDitemukanError("Aset tidak ditemukan.");
    const id = await repo.tambahKomentar({ idPengguna: aktor.id, idAset, idPeminjaman: null, isi: input.isi }, tx);
    await catatAudit({ idPengguna: aktor.id, aksi: "komentar_ditambah", entitas: "aset", idEntitas: String(idAset) }, tx);
    return id;
  });
}

export async function tambahKomentarPeminjaman(idPeminjaman: number, input: InputKomentar, aktor: PenggunaSesi): Promise<number> {
  return denganTransaksi(async (tx) => {
    if (!(await peminjamanRepo.ambilPeminjaman(idPeminjaman, tx))) throw new TidakDitemukanError("Peminjaman tidak ditemukan.");
    const id = await repo.tambahKomentar({ idPengguna: aktor.id, idAset: null, idPeminjaman, isi: input.isi }, tx);
    await catatAudit({ idPengguna: aktor.id, aksi: "komentar_ditambah", entitas: "peminjaman", idEntitas: String(idPeminjaman) }, tx);
    return id;
  });
}
