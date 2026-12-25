// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { Keputusan, KeputusanTerbaruDto, PersetujuanDto } from "@/features/persetujuan/types";
import { denganTransaksi } from "@/lib/db";
import { DilarangError, KonflikError, TidakDitemukanError } from "@/lib/utils/errors";
import { adalahDuplikat } from "@/lib/utils/sql";
import type { InputKeputusan } from "@/lib/validations/persetujuan";
import { catatAudit } from "@/server/repositories/audit.repository";
import * as asetRepo from "@/server/repositories/aset.repository";
import * as peminjamanRepo from "@/server/repositories/peminjaman.repository";
import * as repo from "@/server/repositories/persetujuan.repository";
import * as riwayat from "@/server/repositories/riwayat.repository";
import type { PenggunaSesi } from "@/types";

export const daftarPersetujuan = (idPeminjaman: number): Promise<PersetujuanDto[]> => repo.daftarPersetujuan(idPeminjaman);
export const daftarKeputusanTerbaru = (batas = 20): Promise<KeputusanTerbaruDto[]> => repo.daftarKeputusanTerbaru(batas);

/** Pengajuan yang menunggu keputusan (terlama dahulu tidak perlu; terbaru di atas). */
export const daftarMenunggu = () => peminjamanRepo.daftarPeminjaman({ status: "PENDING", limit: 100, offset: 0 });

const PESAN_SUKSES: Record<Keputusan, string> = {
  APPROVED: "Peminjaman disetujui. Aset kini berstatus Dipinjam.",
  REJECTED: "Peminjaman ditolak.",
  REVISION_REQUESTED: "Permintaan revisi dikirim ke Admin.",
};
export const pesanKeputusan = (k: Keputusan) => PESAN_SUKSES[k];

/**
 * Keputusan Kepala Cabang atas pengajuan PENDING. Baris peminjaman dikunci (FOR UPDATE)
 * sehingga dua keputusan bersamaan tidak mungkin sama-sama berhasil (BR-08). Keputusan
 * lama tidak pernah dihapus (append-only).
 */
export async function putuskanPeminjaman(idPeminjaman: number, input: InputKeputusan, aktor: PenggunaSesi): Promise<void> {
  // BR-03: pertahanan berlapis selain wajibIzin pada pemanggil
  if (aktor.peran !== "kepala_cabang") throw new DilarangError("Hanya Kepala Cabang yang dapat memutuskan persetujuan.");
  try {
    await denganTransaksi(async (tx) => {
      const p = await peminjamanRepo.ambilPeminjaman(idPeminjaman, tx, true);
      if (!p) throw new TidakDitemukanError("Peminjaman tidak ditemukan.");
      if (p.status !== "PENDING") throw new KonflikError("Pengajuan ini sudah diputuskan atau tidak lagi menunggu persetujuan.");

      if (input.keputusan === "APPROVED") {
        const aset = await asetRepo.ambilAset(p.idAset, tx, true);
        if (!aset) throw new KonflikError("Aset sudah tidak tersedia.");
        // BR-07
        if (aset.status !== "tersedia") throw new KonflikError("Tidak dapat disetujui: aset tidak lagi berstatus Tersedia.");
        if (aset.kondisi !== "layak") throw new KonflikError("Tidak dapat disetujui: kondisi aset Tidak Layak.");
        await peminjamanRepo.ubahStatusPeminjaman(idPeminjaman, "APPROVED", tx);
        await asetRepo.ubahStatusAset(aset.id, "dipinjam", tx); // BR-04
        await riwayat.tambahRiwayat(
          {
            idAset: aset.id,
            idPengguna: aktor.id,
            jenis: "peminjaman_disetujui",
            dataLama: { statusAset: "tersedia" },
            dataBaru: {
              statusAset: "dipinjam",
              namaPeminjam: p.namaPeminjam,
              tanggalPinjam: p.tanggalPinjam,
              tanggalRencanaKembali: p.tanggalRencanaKembali,
            },
          },
          tx,
        );
      } else {
        await peminjamanRepo.ubahStatusPeminjaman(idPeminjaman, input.keputusan, tx); // BR-05: aset tidak berubah
      }

      await repo.tambahPersetujuan({ idPeminjaman, idPengguna: aktor.id, keputusan: input.keputusan, komentar: input.komentar }, tx);
      await catatAudit(
        { idPengguna: aktor.id, aksi: "persetujuan_diputuskan", entitas: "peminjaman", idEntitas: String(idPeminjaman), detail: { keputusan: input.keputusan } },
        tx,
      );
    });
  } catch (error) {
    // Pengaman terakhir: UNIQUE satu peminjaman aktif per aset (A5)
    if (adalahDuplikat(error)) throw new KonflikError("Aset ini sudah memiliki peminjaman aktif lain.");
    throw error;
  }
}

/**
 * Menghapus keputusan dari daftar "Keputusan terbaru" Kepala Cabang. Catatan keputusan tetap
 * tersimpan permanen (BR-08) dan tetap tampil di detail peminjaman; kejadian dicatat di audit.
 */
export async function hapusKeputusanDariDaftar(idPersetujuan: number, aktor: PenggunaSesi): Promise<void> {
  if (aktor.peran !== "kepala_cabang") throw new DilarangError("Hanya Kepala Cabang yang dapat menghapus riwayat keputusan.");
  await denganTransaksi(async (tx) => {
    const berhasil = await repo.sembunyikanKeputusan(idPersetujuan, aktor.id, tx);
    if (!berhasil) throw new TidakDitemukanError("Riwayat keputusan tidak ditemukan atau sudah dihapus.");
    await catatAudit({ idPengguna: aktor.id, aksi: "keputusan_dihapus_dari_daftar", entitas: "persetujuan", idEntitas: String(idPersetujuan) }, tx);
  });
}
