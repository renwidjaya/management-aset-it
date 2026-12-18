// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import type { DataDashboard } from "@/features/dashboard/types";
import * as repo from "@/server/repositories/dashboard.repository";

export const jumlahMenunggu = () => repo.hitungMenunggu();

/** Semua angka dihitung dari database pada setiap permintaan (tanpa cache). */
export async function ambilDashboard(): Promise<DataDashboard> {
  const [ringkasan, perKategori, aktivitas] = await Promise.all([repo.ambilRingkasan(), repo.distribusiKategori(), repo.aktivitasTerbaru(8)]);
  return { ringkasan, perKategori, aktivitas };
}
