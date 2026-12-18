// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { FilterPemeliharaan, PemeliharaanDto } from "@/features/pemeliharaan/types";
import { STATUS_AKTIF_PEMELIHARAAN } from "@/features/pemeliharaan/types";
import { denganTransaksi, type Pelaksana } from "@/lib/db";
import { KonflikError, TidakDitemukanError, ValidasiError } from "@/lib/utils/errors";
import type { InputLaporPemeliharaan, InputSelesaiPemeliharaan } from "@/lib/validations/pemeliharaan";
import { catatAudit } from "@/server/repositories/audit.repository";
import * as asetRepo from "@/server/repositories/aset.repository";
import * as repo from "@/server/repositories/pemeliharaan.repository";
import * as riwayat from "@/server/repositories/riwayat.repository";
import type { PenggunaSesi } from "@/types";

export const daftarPemeliharaan = (filter: FilterPemeliharaan) => repo.daftarPemeliharaan(filter);

export async function ambilPemeliharaan(id: number): Promise<PemeliharaanDto> {
  const p = await repo.ambilPemeliharaan(id);
  if (!p) throw new TidakDitemukanError("Data pemeliharaan tidak ditemukan.");
  return p;
}

async function ambilTerkunci(id: number, tx: Pelaksana): Promise<PemeliharaanDto> {
  const p = await repo.ambilPemeliharaan(id, tx, true);
  if (!p) throw new TidakDitemukanError("Data pemeliharaan tidak ditemukan.");
  return p;
}

function pastikanAktif(p: PemeliharaanDto): void {
  if (!STATUS_AKTIF_PEMELIHARAAN.includes(p.status)) throw new KonflikError("Pemeliharaan ini sudah selesai atau dibatalkan.");
}

export async function laporPemeliharaan(input: InputLaporPemeliharaan, aktor: PenggunaSesi): Promise<number> {
  return denganTransaksi(async (tx) => {
    const aset = await asetRepo.ambilAset(input.idAset, tx, true);
    if (!aset) throw new ValidasiError("Aset yang dipilih tidak ditemukan.");
    if (aset.status !== "tersedia") {
      const alasan: Record<string, string> = {
        dipinjam: "Aset sedang dipinjam. Catat pengembalian terlebih dahulu.",
        pemeliharaan: "Aset sudah dalam pemeliharaan.",
        nonaktif: "Aset berstatus nonaktif.",
      };
      throw new KonflikError(alasan[aset.status] ?? "Aset tidak dapat dipelihara saat ini.");
    }
    const id = await repo.tambahPemeliharaan({ ...input, idPengguna: aktor.id }, tx);
    await asetRepo.ubahStatusAset(aset.id, "pemeliharaan", tx);
    await riwayat.tambahRiwayat(
      {
        idAset: aset.id,
        idPengguna: aktor.id,
        jenis: "pemeliharaan",
        dataLama: { statusAset: "tersedia" },
        dataBaru: { statusAset: "pemeliharaan", tahap: "dilaporkan", deskripsi: input.deskripsi },
      },
      tx,
    );
    await catatAudit({ idPengguna: aktor.id, aksi: "pemeliharaan_dilaporkan", entitas: "pemeliharaan", idEntitas: String(id) }, tx);
    return id;
  });
}

export async function prosesPemeliharaan(id: number, aktor: PenggunaSesi): Promise<void> {
  await denganTransaksi(async (tx) => {
    const p = await ambilTerkunci(id, tx);
    if (p.status !== "dilaporkan") throw new KonflikError("Hanya laporan berstatus Dilaporkan yang dapat diproses.");
    await repo.ubahStatusPemeliharaan(id, "diproses", tx);
    await riwayat.tambahRiwayat({ idAset: p.idAset, idPengguna: aktor.id, jenis: "pemeliharaan", dataBaru: { tahap: "diproses" } }, tx);
    await catatAudit({ idPengguna: aktor.id, aksi: "pemeliharaan_diproses", entitas: "pemeliharaan", idEntitas: String(id) }, tx);
  });
}

export async function selesaikanPemeliharaan(id: number, input: InputSelesaiPemeliharaan, aktor: PenggunaSesi): Promise<void> {
  await denganTransaksi(async (tx) => {
    const p = await ambilTerkunci(id, tx);
    pastikanAktif(p);
    if (input.tanggalSelesai < p.tanggalLaporan) throw new ValidasiError("Tanggal selesai tidak boleh sebelum tanggal laporan.");
    const aset = await asetRepo.ambilAset(p.idAset, tx, true);
    await repo.selesaikanPemeliharaan(id, { tanggalSelesai: input.tanggalSelesai, biaya: input.biaya }, tx);
    if (aset) {
      if (aset.status === "pemeliharaan") await asetRepo.ubahStatusAset(aset.id, "tersedia", tx);
      await asetRepo.ubahKondisiAset(aset.id, input.kondisiSetelah, input.keteranganKondisi, tx);
      await riwayat.tambahRiwayat(
        {
          idAset: aset.id,
          idPengguna: aktor.id,
          jenis: "pemeliharaan",
          dataLama: { statusAset: aset.status, kondisi: aset.kondisi },
          dataBaru: {
            statusAset: "tersedia",
            tahap: "selesai",
            kondisi: input.kondisiSetelah,
            ...(input.biaya !== null ? { biaya: input.biaya } : {}),
          },
        },
        tx,
      );
    }
    await catatAudit({ idPengguna: aktor.id, aksi: "pemeliharaan_selesai", entitas: "pemeliharaan", idEntitas: String(id) }, tx);
  });
}

export async function batalkanPemeliharaan(id: number, aktor: PenggunaSesi): Promise<void> {
  await denganTransaksi(async (tx) => {
    const p = await ambilTerkunci(id, tx);
    pastikanAktif(p);
    const aset = await asetRepo.ambilAset(p.idAset, tx, true);
    await repo.ubahStatusPemeliharaan(id, "dibatalkan", tx);
    if (aset) {
      if (aset.status === "pemeliharaan") await asetRepo.ubahStatusAset(aset.id, "tersedia", tx);
      await riwayat.tambahRiwayat(
        {
          idAset: aset.id,
          idPengguna: aktor.id,
          jenis: "pemeliharaan",
          dataLama: { statusAset: aset.status },
          dataBaru: { statusAset: "tersedia", tahap: "dibatalkan" },
        },
        tx,
      );
    }
    await catatAudit({ idPengguna: aktor.id, aksi: "pemeliharaan_dibatalkan", entitas: "pemeliharaan", idEntitas: String(id) }, tx);
  });
}
