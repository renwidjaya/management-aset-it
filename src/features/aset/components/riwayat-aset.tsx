// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/states";
import { LABEL_AKTIVITAS, LABEL_BIDANG, type RiwayatDto } from "@/features/aset/types";
import { formatMasaAset, formatRupiah, formatTanggal, formatWaktu } from "@/lib/utils/format";

interface Props {
  riwayat: RiwayatDto[];
  namaKategori: Record<number, string>;
  namaLokasi: Record<number, string>;
}

const STATUS_LABEL: Record<string, string> = { tersedia: "Tersedia", dipinjam: "Dipinjam", pemeliharaan: "Pemeliharaan", nonaktif: "Nonaktif" };
const TAHAP_LABEL: Record<string, string> = { dilaporkan: "Dilaporkan", diproses: "Diproses", selesai: "Selesai", dibatalkan: "Dibatalkan" };

function tampilNilai(bidang: string, nilai: unknown, p: Pick<Props, "namaKategori" | "namaLokasi">): string {
  if (nilai === null || nilai === undefined || nilai === "") return "-";
  switch (bidang) {
    case "idKategori":
      return p.namaKategori[Number(nilai)] ?? `ID ${String(nilai)}`;
    case "idLokasi":
      return p.namaLokasi[Number(nilai)] ?? `ID ${String(nilai)}`;
    case "nilaiBeli":
    case "nilaiJual":
      return formatRupiah(Number(nilai));
    case "masaAset":
      return formatMasaAset(Number(nilai));
    case "tanggalPembelian":
      return formatTanggal(String(nilai));
    case "kondisi":
    case "kondisiKembali":
      return nilai === "layak" ? "Layak" : "Tidak Layak";
    case "statusAset":
      return STATUS_LABEL[String(nilai)] ?? String(nilai);
    case "tanggalKembali":
    case "tanggalPinjam":
    case "tanggalRencanaKembali":
      return formatTanggal(String(nilai));
    case "tahap":
      return TAHAP_LABEL[String(nilai)] ?? String(nilai);
    default:
      return String(nilai);
  }
}

export function RiwayatAset({ riwayat, namaKategori, namaLokasi }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Riwayat aset</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {riwayat.length === 0 ? (
          <EmptyState judul="Belum ada riwayat" />
        ) : (
          <ol className="divide-y divide-border">
            {riwayat.map((r) => {
              const bidang = Object.keys(r.dataBaru ?? {});
              return (
                <li key={r.id} className="px-5 py-3 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-medium">{LABEL_AKTIVITAS[r.aktivitas] ?? r.aktivitas}</p>
                    <p className="text-xs text-neutral">
                      {r.pelaku} · {formatWaktu(r.waktu)}
                    </p>
                  </div>
                  {r.aktivitas !== "aset_dibuat" && r.aktivitas !== "aset_dihapus" && bidang.length > 0 ? (
                    <ul className="mt-1 space-y-0.5 text-neutral">
                      {bidang.map((b) => (
                        <li key={b}>
                          <span className="font-medium text-foreground">{LABEL_BIDANG[b] ?? b}</span>:{" "}
                          {r.dataLama && b in r.dataLama ? <>{tampilNilai(b, r.dataLama[b], { namaKategori, namaLokasi })} → </> : null}
                          {tampilNilai(b, r.dataBaru?.[b], { namaKategori, namaLokasi })}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
