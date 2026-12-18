// @copy right
// @renwidjaya
// www.renwidjaya.my.id

export interface LokasiDto {
  id: number;
  cabang: string;
  gedung: string | null;
  lantai: string | null;
  ruangan: string | null;
  keterangan: string | null;
  jumlahAset: number;
  dibuat: string;
}

export interface FilterLokasi {
  q?: string;
  limit: number;
  offset: number;
}

/** "Gading Serpong › Gedung A › Lt. 2 › Ruang Server" */
export function labelLokasi(l: Pick<LokasiDto, "cabang" | "gedung" | "lantai" | "ruangan">): string {
  return [l.cabang, l.gedung, l.lantai ? `Lt. ${l.lantai}` : null, l.ruangan].filter(Boolean).join(" › ");
}
