// @copy right
// @renwidjaya
// www.renwidjaya.my.id

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "2026-12-19" -> "19 Des 2026". Diformat dari string agar tidak bergeser zona waktu. */
export function formatTanggal(nilai: string | null | undefined): string {
  if (!nilai) return "-";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(nilai);
  if (!m) return nilai;
  return `${Number(m[3])} ${BULAN[Number(m[2]) - 1] ?? m[2]} ${m[1]}`;
}

/** "2026-12-19 08:05:00" -> "19 Des 2026 08:05". */
export function formatWaktu(nilai: string | null | undefined): string {
  if (!nilai) return "-";
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(nilai);
  return m ? `${formatTanggal(m[1])} ${m[2]}` : formatTanggal(nilai);
}

const RUPIAH = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export function formatRupiah(nilai: string | number | null | undefined): string {
  if (nilai === null || nilai === undefined || nilai === "") return "-";
  const n = Number(nilai);
  return Number.isFinite(n) ? RUPIAH.format(n) : "-";
}

/** 18 -> "1 tahun 6 bulan". */
export function formatMasaAset(bulan: number | null | undefined): string {
  if (!bulan) return "-";
  const t = Math.floor(bulan / 12);
  const b = bulan % 12;
  return [t ? `${t} tahun` : "", b ? `${b} bulan` : ""].filter(Boolean).join(" ");
}

/** Tanggal hari ini (YYYY-MM-DD) menurut zona waktu WIB, untuk nilai awal form dan pengecekan keterlambatan. */
export function hariIni(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
}

/** Waktu sekarang menurut WIB, format "YYYY-MM-DD HH:mm:ss" (untuk cap waktu cetak). */
export function sekarangWib(): string {
  return new Date().toLocaleString("sv-SE", { timeZone: "Asia/Jakarta" });
}
