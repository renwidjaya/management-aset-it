// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { AsetDetailDto } from "@/features/aset/types";
import type { FilterPeminjaman, PeminjamanDto } from "@/features/peminjaman/types";
import { dapatDihapus, masihDipinjam, STATUS_BISA_DIBATALKAN, STATUS_BISA_DIUBAH } from "@/features/peminjaman/types";
import { denganTransaksi, type Pelaksana } from "@/lib/db";
import { KonflikError, TidakDitemukanError, ValidasiError } from "@/lib/utils/errors";
import { adalahDuplikat } from "@/lib/utils/sql";
import type { InputPeminjamanBaru, InputPeminjamanUbah, InputPengembalian } from "@/lib/validations/peminjaman";
import { catatAudit } from "@/server/repositories/audit.repository";
import * as asetRepo from "@/server/repositories/aset.repository";
import * as repo from "@/server/repositories/peminjaman.repository";
import * as riwayat from "@/server/repositories/riwayat.repository";
import type { PenggunaSesi, StatusPeminjaman } from "@/types";

export const daftarPeminjaman = (filter: FilterPeminjaman) => repo.daftarPeminjaman(filter);

export async function ambilPeminjaman(id: number): Promise<PeminjamanDto> {
  const p = await repo.ambilPeminjaman(id);
  if (!p) throw new TidakDitemukanError("Peminjaman tidak ditemukan.");
  return p;
}

/** Aturan dasar: hanya aset tersedia dan layak yang dapat diajukan untuk dipinjam. */
function pastikanBisaDipinjam(a: AsetDetailDto): void {
  if (a.status !== "tersedia") {
    const alasan: Record<string, string> = {
      dipinjam: "Aset sedang dipinjam.",
      pemeliharaan: "Aset sedang dalam pemeliharaan.",
      nonaktif: "Aset berstatus nonaktif.",
    };
    throw new KonflikError(alasan[a.status] ?? "Aset tidak tersedia untuk dipinjam.");
  }
  if (a.kondisi !== "layak") throw new KonflikError("Aset dengan kondisi Tidak Layak tidak dapat dipinjam.");
}

async function ambilTerkunci(id: number, tx: Pelaksana): Promise<PeminjamanDto> {
  const p = await repo.ambilPeminjaman(id, tx, true);
  if (!p) throw new TidakDitemukanError("Peminjaman tidak ditemukan.");
  return p;
}

export async function buatPeminjaman(input: InputPeminjamanBaru, aktor: PenggunaSesi): Promise<number> {
  return denganTransaksi(async (tx) => {
    const aset = await asetRepo.ambilAset(input.idAset, tx, true);
    if (!aset) throw new ValidasiError("Aset yang dipilih tidak ditemukan.");
    pastikanBisaDipinjam(aset);
    const id = await repo.tambahPeminjaman({ ...input, idPengguna: aktor.id }, tx);
    await catatAudit(
      { idPengguna: aktor.id, aksi: "peminjaman_dibuat", entitas: "peminjaman", idEntitas: String(id), detail: { idAset: input.idAset, peminjam: input.namaPeminjam } },
      tx,
    );
    return id;
  });
}

export async function ubahPeminjaman(id: number, input: InputPeminjamanUbah, aktor: PenggunaSesi): Promise<void> {
  await denganTransaksi(async (tx) => {
    const lama = await ambilTerkunci(id, tx);
    if (!STATUS_BISA_DIUBAH.includes(lama.status)) {
      throw new KonflikError("Peminjaman hanya dapat diubah saat berstatus Draft atau Perlu Revisi.");
    }
    await repo.ubahPeminjaman(id, input, tx);
    await catatAudit({ idPengguna: aktor.id, aksi: "peminjaman_diubah", entitas: "peminjaman", idEntitas: String(id) }, tx);
  });
}

/** DRAFT / REVISION_REQUESTED -> PENDING (BR-06: revisi dikirim ulang kembali PENDING). */
export async function kirimPeminjaman(id: number, aktor: PenggunaSesi): Promise<void> {
  await denganTransaksi(async (tx) => {
    const p = await ambilTerkunci(id, tx);
    if (!STATUS_BISA_DIUBAH.includes(p.status)) throw new KonflikError("Hanya peminjaman Draft atau Perlu Revisi yang dapat dikirim.");
    const aset = await asetRepo.ambilAset(p.idAset, tx, true);
    if (!aset) throw new KonflikError("Aset sudah tidak tersedia.");
    pastikanBisaDipinjam(aset);
    if ((await repo.hitungPendingLain(p.idAset, id, tx)) > 0) {
      throw new KonflikError("Aset ini sudah memiliki pengajuan lain yang menunggu persetujuan.");
    }
    await repo.ubahStatusPeminjaman(id, "PENDING", tx);
    await catatAudit(
      { idPengguna: aktor.id, aksi: "peminjaman_dikirim", entitas: "peminjaman", idEntitas: String(id), detail: { dari: p.status } },
      tx,
    );
  });
}

export async function batalkanPeminjaman(id: number, aktor: PenggunaSesi): Promise<void> {
  await denganTransaksi(async (tx) => {
    const p = await ambilTerkunci(id, tx);
    if (!STATUS_BISA_DIBATALKAN.includes(p.status)) {
      throw new KonflikError("Hanya peminjaman Draft, Menunggu Persetujuan, atau Perlu Revisi yang dapat dibatalkan.");
    }
    await repo.ubahStatusPeminjaman(id, "CANCELLED", tx);
    await catatAudit(
      { idPengguna: aktor.id, aksi: "peminjaman_dibatalkan", entitas: "peminjaman", idEntitas: String(id), detail: { dari: p.status } },
      tx,
    );
  });
}

/**
 * Menghapus peminjaman dari daftar (soft delete); riwayat terkait tetap tersimpan. Semua status boleh
 * kecuali yang sedang diproses (menunggu persetujuan). Bila aset masih dipinjam, aset dibebaskan
 * (kembali Tersedia) dan peminjaman ditandai Dibatalkan agar aset tidak tersangkut.
 */
export async function hapusPeminjaman(id: number, aktor: PenggunaSesi): Promise<void> {
  await denganTransaksi(async (tx) => {
    const p = await ambilTerkunci(id, tx);
    if (!dapatDihapus(p)) {
      throw new KonflikError("Peminjaman yang sedang menunggu persetujuan tidak dapat dihapus. Batalkan dahulu.");
    }
    if (masihDipinjam(p)) {
      const aset = await asetRepo.ambilAset(p.idAset, tx, true);
      if (aset) {
        if (aset.status === "dipinjam") await asetRepo.ubahStatusAset(aset.id, "tersedia", tx);
        await riwayat.tambahRiwayat(
          {
            idAset: aset.id,
            idPengguna: aktor.id,
            jenis: "peminjaman_dikembalikan",
            dataLama: { statusAset: aset.status },
            dataBaru: { statusAset: "tersedia", namaPeminjam: p.namaPeminjam, dibebaskanKarenaDihapus: true },
          },
          tx,
        );
      }
      await repo.ubahStatusPeminjaman(id, "CANCELLED", tx);
    }
    if (!(await repo.tandaiPeminjamanDihapus(id, aktor.id, tx))) throw new TidakDitemukanError("Peminjaman tidak ditemukan atau sudah dihapus.");
    await catatAudit(
      { idPengguna: aktor.id, aksi: "peminjaman_dihapus", entitas: "peminjaman", idEntitas: String(id), detail: { status: p.status } },
      tx,
    );
  });
}

/** Pengembalian aset: peminjaman APPROVED yang belum dikembalikan. Aset kembali tersedia. */
export async function catatPengembalian(id: number, input: InputPengembalian, aktor: PenggunaSesi): Promise<void> {
  try {
    await denganTransaksi(async (tx) => {
      const p = await ambilTerkunci(id, tx);
      const status: StatusPeminjaman = p.status;
      if (status !== "APPROVED") throw new KonflikError("Hanya peminjaman yang sudah disetujui yang dapat dikembalikan.");
      if (p.tanggalKembali !== null) throw new KonflikError("Aset ini sudah dicatat dikembalikan.");
      if (input.tanggalKembali < p.tanggalPinjam) throw new ValidasiError("Tanggal kembali tidak boleh sebelum tanggal pinjam.");

      const aset = await asetRepo.ambilAset(p.idAset, tx, true);
      await repo.catatPengembalian(id, input, tx);
      if (aset) {
        if (aset.status === "dipinjam") await asetRepo.ubahStatusAset(aset.id, "tersedia", tx);
        if (input.kondisiKembali === "tidak_layak") {
          await asetRepo.ubahKondisiAset(aset.id, "tidak_layak", input.keteranganKembali, tx);
        }
        await riwayat.tambahRiwayat(
          {
            idAset: aset.id,
            idPengguna: aktor.id,
            jenis: "peminjaman_dikembalikan",
            dataLama: { statusAset: aset.status },
            dataBaru: {
              statusAset: "tersedia",
              namaPeminjam: p.namaPeminjam,
              tanggalKembali: input.tanggalKembali,
              kondisiKembali: input.kondisiKembali,
              ...(input.keteranganKembali ? { keteranganKembali: input.keteranganKembali } : {}),
            },
          },
          tx,
        );
      }
      await catatAudit(
        { idPengguna: aktor.id, aksi: "peminjaman_dikembalikan", entitas: "peminjaman", idEntitas: String(id), detail: { kondisi: input.kondisiKembali } },
        tx,
      );
    });
  } catch (error) {
    if (adalahDuplikat(error)) throw new KonflikError("Data peminjaman bentrok dengan peminjaman lain. Muat ulang halaman.");
    throw error;
  }
}
