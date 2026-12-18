// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { DataNotifikasi, ItemNotifikasi, NadaNotifikasi } from "@/features/notifikasi/types";
import type { Keputusan } from "@/features/persetujuan/types";
import { bolehkah } from "@/server/permissions/matriks";
import * as layanan from "@/server/services/persetujuan.service";
import type { PenggunaSesi } from "@/types";

const BATAS = 8;

const KEPUTUSAN: Record<Keputusan, { judul: string; nada: NadaNotifikasi }> = {
  APPROVED: { judul: "Pengajuan disetujui", nada: "sukses" },
  REJECTED: { judul: "Pengajuan ditolak", nada: "bahaya" },
  REVISION_REQUESTED: { judul: "Pengajuan perlu direvisi", nada: "info" },
};

/**
 * Notifikasi untuk lonceng di header.
 * - Kepala Cabang: pengajuan yang menunggu keputusan (lencana = jumlahnya).
 * - Admin: keputusan terbaru atas pengajuan (tanpa lencana, karena belum ada status "dibaca").
 */
export async function ambilNotifikasi(sesi: PenggunaSesi): Promise<DataNotifikasi> {
  if (bolehkah(sesi.peran, "persetujuan.putuskan")) {
    const menunggu = await layanan.daftarMenunggu();
    const item: ItemNotifikasi[] = menunggu.data.slice(0, BATAS).map((p) => ({
      id: `menunggu-${p.id}`,
      judul: `${p.kodeAset} · ${p.namaAset}`,
      teks: `Diajukan untuk ${p.namaPeminjam} oleh ${p.pengaju}`,
      waktu: p.dibuat,
      href: `/peminjaman/${p.id}`,
      nada: "peringatan",
    }));
    return { judulDaftar: "Menunggu keputusan Anda", jumlah: menunggu.total, item, hrefSemua: "/persetujuan" };
  }

  const terbaru = await layanan.daftarKeputusanTerbaru(BATAS);
  const item: ItemNotifikasi[] = terbaru.map((k) => ({
    id: `keputusan-${k.id}`,
    judul: KEPUTUSAN[k.keputusan].judul,
    teks: `${k.kodeAset} · ${k.namaAset} (${k.namaPeminjam}) oleh ${k.pemutus}`,
    waktu: k.waktu,
    href: `/peminjaman/${k.idPeminjaman}`,
    nada: KEPUTUSAN[k.keputusan].nada,
  }));
  return { judulDaftar: "Keputusan terbaru", jumlah: 0, item, hrefSemua: "/peminjaman" };
}
