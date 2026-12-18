// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { FormKomentar } from "@/features/komentar/components/form-komentar";
import type { KomentarDto } from "@/features/persetujuan/types";
import { formatWaktu } from "@/lib/utils/format";

/** Daftar komentar (terbaru di atas) dan form tambah. Komentar tidak dapat diubah atau dihapus. */
export function KartuKomentar({ komentar, target, id, bolehTulis }: { komentar: KomentarDto[]; target: "aset" | "peminjaman"; id: number; bolehTulis: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Komentar ({komentar.length})</CardTitle>
      </CardHeader>
      {komentar.length === 0 ? (
        <p className="px-5 pb-4 text-sm text-neutral">Belum ada komentar.</p>
      ) : (
        <ul className="divide-y divide-border">
          {komentar.map((k) => (
            <li key={k.id} className="px-5 py-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{k.pengguna}</span>
                <StatusBadge status={k.peran} />
                <span className="text-xs text-neutral">{formatWaktu(k.waktu)}</span>
              </div>
              <p className="mt-1 whitespace-pre-line">{k.isi}</p>
            </li>
          ))}
        </ul>
      )}
      {bolehTulis ? <FormKomentar target={target} id={id} /> : null}
    </Card>
  );
}
