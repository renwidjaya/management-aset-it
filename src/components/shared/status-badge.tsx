// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { Badge, type NadaBadge } from "@/components/ui/badge";

const PETA: Record<string, { label: string; nada: NadaBadge }> = {
  // akun & peran
  aktif: { label: "Aktif", nada: "sukses" },
  admin: { label: "Admin", nada: "info" },
  kepala_cabang: { label: "Kepala Cabang", nada: "peringatan" },
  // kondisi fisik
  layak: { label: "Layak", nada: "sukses" },
  tidak_layak: { label: "Tidak Layak", nada: "bahaya" },
  // status operasional aset
  tersedia: { label: "Tersedia", nada: "sukses" },
  dipinjam: { label: "Dipinjam", nada: "info" },
  pemeliharaan: { label: "Pemeliharaan", nada: "peringatan" },
  nonaktif: { label: "Nonaktif", nada: "netral" },
  // persetujuan / peminjaman
  DRAFT: { label: "Draft", nada: "netral" },
  PENDING: { label: "Menunggu Persetujuan", nada: "peringatan" },
  APPROVED: { label: "Disetujui", nada: "sukses" },
  REJECTED: { label: "Ditolak", nada: "bahaya" },
  REVISION_REQUESTED: { label: "Perlu Revisi", nada: "info" },
  CANCELLED: { label: "Dibatalkan", nada: "netral" },
  // status pemeliharaan
  dilaporkan: { label: "Dilaporkan", nada: "peringatan" },
  diproses: { label: "Diproses", nada: "info" },
  selesai: { label: "Selesai", nada: "sukses" },
  dibatalkan: { label: "Dibatalkan", nada: "netral" },
};

export function StatusBadge({ status }: { status: string }) {
  const item = PETA[status] ?? { label: status, nada: "netral" as const };
  return <Badge nada={item.nada}>{item.label}</Badge>;
}
