// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/**
 * Efek suara notifikasi yang disintesis dengan Web Audio (tanpa berkas audio).
 * - sukses : "ting" dua nada seperti lonceng kaca notifikasi ponsel.
 * - gagal  : "dung-dung" rendah yang lembut, tidak mengagetkan.
 * Pengguna dapat mematikannya; pilihan disimpan di peramban.
 */

const KUNCI = "aset:bunyi";
const EVENT_UBAH = "aset:bunyi-ubah";

let konteks: AudioContext | null = null;

function ambilKonteks(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Kelas = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Kelas) return null;
  konteks ??= new Kelas();
  // Peramban menahan audio sampai ada interaksi; submit/klik pengguna sudah cukup.
  if (konteks.state === "suspended") void konteks.resume();
  return konteks;
}

/**
 * Membuka konteks audio pada interaksi pertama pengguna. Safari/iOS dan Chrome hanya mengizinkan
 * audio yang dimulai dari gestur; tanpa ini, bunyi yang dipicu setelah `await` (hasil aksi server) bisa diblokir.
 */
export function siapkanBunyi(): () => void {
  const buka = () => {
    ambilKonteks();
    selesai();
  };
  const peristiwa = ["pointerdown", "keydown", "touchstart"] as const;
  const selesai = () => peristiwa.forEach((p) => window.removeEventListener(p, buka));
  peristiwa.forEach((p) => window.addEventListener(p, buka, { passive: true }));
  return selesai;
}

export function bunyiAktif(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(KUNCI) !== "mati";
  } catch {
    return true;
  }
}

export function aturBunyi(aktif: boolean): void {
  try {
    window.localStorage.setItem(KUNCI, aktif ? "hidup" : "mati");
  } catch {
    /* penyimpanan diblokir: abaikan */
  }
  window.dispatchEvent(new Event(EVENT_UBAH));
  if (aktif) mainkanSukses(); // beri contoh suaranya
}

/** Berlangganan perubahan pengaturan bunyi (dipakai useSyncExternalStore). */
export function langgananBunyi(callback: () => void): () => void {
  window.addEventListener(EVENT_UBAH, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT_UBAH, callback);
    window.removeEventListener("storage", callback);
  };
}

interface Nada {
  frekuensi: number;
  mulai: number; // detik dari sekarang
  durasi: number;
  volume: number;
  tipe?: OscillatorType;
}

function mainkan(daftar: Nada[]): void {
  if (!bunyiAktif()) return;
  const ctx = ambilKonteks();
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);

  for (const n of daftar) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = n.tipe ?? "sine";
    osc.frequency.setValueAtTime(n.frekuensi, t0 + n.mulai);
    // Serangan sangat cepat lalu meluruh eksponensial: karakter lonceng.
    gain.gain.setValueAtTime(0.0001, t0 + n.mulai);
    gain.gain.exponentialRampToValueAtTime(n.volume, t0 + n.mulai + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + n.mulai + n.durasi);
    osc.connect(gain).connect(master);
    osc.start(t0 + n.mulai);
    osc.stop(t0 + n.mulai + n.durasi + 0.05);
  }
}

/** "Ting" dua nada (E6 lalu B6) dengan harmonik halus. */
export function mainkanSukses(): void {
  mainkan([
    { frekuensi: 1318.5, mulai: 0, durasi: 0.9, volume: 0.22 },
    { frekuensi: 2637, mulai: 0, durasi: 0.45, volume: 0.05 },
    { frekuensi: 1975.5, mulai: 0.11, durasi: 1.1, volume: 0.2 },
    { frekuensi: 3951, mulai: 0.11, durasi: 0.5, volume: 0.04 },
  ]);
}

/** "Dung-dung" rendah turun nada. */
export function mainkanGagal(): void {
  mainkan([
    { frekuensi: 233, mulai: 0, durasi: 0.28, volume: 0.28, tipe: "triangle" },
    { frekuensi: 175, mulai: 0.16, durasi: 0.42, volume: 0.28, tipe: "triangle" },
  ]);
}
