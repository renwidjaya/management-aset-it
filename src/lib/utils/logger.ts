// @copy right
// @renwidjaya
// www.renwidjaya.my.id

type Level = "debug" | "info" | "warn" | "error";
type Konteks = Record<string, unknown>;

const URUTAN: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const KUNCI_RAHASIA = /pass|secret|token|authorization|cookie|database_url/i;

function minimumLevel(): Level {
  return process.env.NODE_ENV === "production" ? "info" : "debug";
}

function sensor(nilai: unknown, kedalaman = 0): unknown {
  if (nilai instanceof Error) {
    return { nama: nilai.name, pesan: nilai.message, ...(process.env.NODE_ENV === "production" ? {} : { stack: nilai.stack }) };
  }
  if (kedalaman > 4 || nilai === null || typeof nilai !== "object") return nilai;
  if (Array.isArray(nilai)) return nilai.map((x) => sensor(x, kedalaman + 1));
  return Object.fromEntries(
    Object.entries(nilai as Konteks).map(([k, v]) => [k, KUNCI_RAHASIA.test(k) ? "[DISENSOR]" : sensor(v, kedalaman + 1)]),
  );
}

function catat(level: Level, pesan: string, konteks?: Konteks): void {
  if (URUTAN[level] < URUTAN[minimumLevel()]) return;
  const baris = JSON.stringify({
    waktu: new Date().toISOString(),
    level,
    pesan,
    ...(konteks ? { konteks: sensor(konteks) } : {}),
  });
  if (level === "error") console.error(baris);
  else if (level === "warn") console.warn(baris);
  else console.log(baris);
}

/** Logger terstruktur (JSON per baris). Kunci berisi password/token/secret otomatis disensor. */
export const logger = {
  debug: (pesan: string, konteks?: Konteks) => catat("debug", pesan, konteks),
  info: (pesan: string, konteks?: Konteks) => catat("info", pesan, konteks),
  warn: (pesan: string, konteks?: Konteks) => catat("warn", pesan, konteks),
  error: (pesan: string, konteks?: Konteks) => catat("error", pesan, konteks),
};
