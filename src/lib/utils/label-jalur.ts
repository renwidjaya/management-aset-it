// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/**
 * Penyimpanan kecil (di sisi klien) untuk nama/kode halaman detail yang ditampilkan di breadcrumb,
 * mis. "/aset/12" -> "LPT-2026-001". Halaman detail mengisinya, header membacanya.
 */
const peta = new Map<string, string>();
const pendengar = new Set<() => void>();
let versi = 0;

export function aturLabelJalur(href: string, label: string): void {
  if (peta.get(href) === label) return;
  peta.set(href, label);
  versi += 1;
  pendengar.forEach((p) => p());
}

export function langgananLabelJalur(fn: () => void): () => void {
  pendengar.add(fn);
  return () => {
    pendengar.delete(fn);
  };
}

export const versiLabelJalur = () => versi;
export const ambilLabelJalur = (href: string) => peta.get(href);
