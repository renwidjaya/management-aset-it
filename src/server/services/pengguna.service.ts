// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import bcrypt from "bcryptjs";
import type { FilterPengguna, PenggunaDto } from "@/features/pengguna/types";
import { denganTransaksi } from "@/lib/db";
import { KonflikError, TidakDitemukanError } from "@/lib/utils/errors";
import { adalahDuplikat } from "@/lib/utils/sql";
import type { InputPenggunaBaru, InputPenggunaUbah } from "@/lib/validations/pengguna";
import { catatAudit } from "@/server/repositories/audit.repository";
import * as repo from "@/server/repositories/pengguna.repository";
import type { PenggunaSesi } from "@/types";

const BCRYPT_COST = 12;
const PESAN_USERNAME = "Username sudah dipakai pengguna lain.";

export function daftarPengguna(filter: FilterPengguna) {
  return repo.daftarPengguna(filter);
}

export async function ambilPengguna(id: number): Promise<PenggunaDto> {
  const p = await repo.ambilPengguna(id);
  if (!p) throw new TidakDitemukanError("Pengguna tidak ditemukan.");
  return p;
}

export async function buatPengguna(input: InputPenggunaBaru, aktor: PenggunaSesi): Promise<number> {
  const hashPassword = await bcrypt.hash(input.password, BCRYPT_COST);
  try {
    return await denganTransaksi(async (tx) => {
      const id = await repo.tambahPengguna(
        { nama: input.nama, username: input.username, hashPassword, peran: input.peran, aktif: input.aktif },
        tx,
      );
      await catatAudit(
        {
          idPengguna: aktor.id,
          aksi: "pengguna_dibuat",
          entitas: "pengguna",
          idEntitas: String(id),
          detail: { username: input.username, peran: input.peran, aktif: input.aktif },
        },
        tx,
      );
      return id;
    });
  } catch (error) {
    if (adalahDuplikat(error)) throw new KonflikError(PESAN_USERNAME);
    throw error;
  }
}

export async function ubahPengguna(id: number, input: InputPenggunaUbah, aktor: PenggunaSesi): Promise<void> {
  const hashPassword = input.password ? await bcrypt.hash(input.password, BCRYPT_COST) : null;
  try {
    await denganTransaksi(async (tx) => {
      const lama = await repo.ambilPengguna(id, tx, true);
      if (!lama) throw new TidakDitemukanError("Pengguna tidak ditemukan.");

      if (id === aktor.id && (input.peran !== lama.peran || !input.aktif)) {
        throw new KonflikError("Anda tidak dapat mengubah peran atau menonaktifkan akun Anda sendiri.");
      }
      const kehilanganAdminAktif = lama.peran === "admin" && lama.aktif && (input.peran !== "admin" || !input.aktif);
      if (kehilanganAdminAktif && (await repo.hitungAdminAktifLain(id, tx)) === 0) {
        throw new KonflikError("Harus tersisa minimal satu Admin aktif.");
      }

      await repo.ubahPengguna(
        id,
        { nama: input.nama, username: input.username, hashPassword, peran: input.peran, aktif: input.aktif },
        tx,
      );
      await catatAudit(
        {
          idPengguna: aktor.id,
          aksi: "pengguna_diubah",
          entitas: "pengguna",
          idEntitas: String(id),
          detail: {
            peranLama: lama.peran,
            peranBaru: input.peran,
            aktifLama: lama.aktif,
            aktifBaru: input.aktif,
            passwordDiganti: hashPassword !== null,
          },
        },
        tx,
      );
    });
  } catch (error) {
    if (adalahDuplikat(error)) throw new KonflikError(PESAN_USERNAME);
    throw error;
  }
}

export async function hapusPengguna(id: number, aktor: PenggunaSesi): Promise<void> {
  await denganTransaksi(async (tx) => {
    const lama = await repo.ambilPengguna(id, tx, true);
    if (!lama) throw new TidakDitemukanError("Pengguna tidak ditemukan.");
    if (id === aktor.id) throw new KonflikError("Anda tidak dapat menghapus akun Anda sendiri.");
    if (lama.peran === "admin" && lama.aktif && (await repo.hitungAdminAktifLain(id, tx)) === 0) {
      throw new KonflikError("Harus tersisa minimal satu Admin aktif.");
    }
    await repo.hapusLunakPengguna(id, tx);
    await catatAudit(
      { idPengguna: aktor.id, aksi: "pengguna_dihapus", entitas: "pengguna", idEntitas: String(id), detail: { username: lama.username } },
      tx,
    );
  });
}
