// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { gayaPemicu } from "@/components/ui/gaya-input";
import { PanelMelayang } from "@/components/ui/panel-melayang";
import { useNilaiPilihan, type PeristiwaPilihan } from "@/components/ui/pakai-nilai-pilihan";
import { cn } from "@/lib/utils/cn";

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const dua = (n: number) => String(n).padStart(2, "0");
const buatIso = (y: number, m: number, d: number) => `${y}-${dua(m + 1)}-${dua(d)}`;

/** "2026-12-19" -> {y, m (0-11), d}; null bila tidak valid. */
function urai(s: string): { y: number; m: number; d: number } | null {
  const h = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!h) return null;
  const y = Number(h[1]);
  const m = Number(h[2]) - 1;
  const d = Number(h[3]);
  const t = new Date(Date.UTC(y, m, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m && t.getUTCDate() === d ? { y, m, d } : null;
}

function geser(s: string, hari: number): string {
  const p = urai(s)!;
  const t = new Date(Date.UTC(p.y, p.m, p.d + hari));
  return buatIso(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
}

function geserBulan(s: string, bulan: number): string {
  const p = urai(s)!;
  const total = p.y * 12 + p.m + bulan;
  const y = Math.floor(total / 12);
  const m = total - y * 12;
  const maks = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return buatIso(y, m, Math.min(p.d, maks));
}

/** Tanggal hari ini menurut WIB (bukan zona waktu perangkat). */
function hariIni(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

function formatTampil(s: string): string {
  const p = urai(s);
  return p ? `${p.d} ${BULAN_PENDEK[p.m]} ${p.y}` : "";
}

export interface InputTanggalProps {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  className?: string;
  /** Batas tanggal (format YYYY-MM-DD). */
  min?: string | number;
  max?: string | number;
  placeholder?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  onChange?: (e: PeristiwaPilihan) => unknown;
  onBlur?: (e: { target: unknown; type?: string }) => unknown;
  ref?: Ref<HTMLInputElement>;
}

/**
 * Pemilih tanggal dengan kalender sendiri (bahasa Indonesia, minggu mulai Senin). Nilainya string
 * "YYYY-MM-DD", sama seperti <input type="date">, jadi dapat memakai register() react-hook-form
 * atau name/defaultValue pada form biasa.
 */
export function InputTanggal({ id, name, value, defaultValue, disabled, className, min: minProp, max: maxProp, placeholder = "Pilih tanggal", onChange, onBlur, ref, ...aria }: InputTanggalProps) {
  const min = minProp === undefined ? undefined : String(minProp);
  const max = maxProp === undefined ? undefined : String(maxProp);
  const idPanel = useId();
  const pemicu = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [buka, setBuka] = useState(false);
  const [mode, setMode] = useState<"hari" | "bulan" | "tahun">("hari");
  const [fokus, setFokus] = useState(hariIni);
  const { nilai, pilih, refGabung, nilaiAwal } = useNilaiPilihan({ value, defaultValue, ref, onChange, fokusKe: pemicu });

  const hari = hariIni();
  const terpilih = urai(nilai) ? nilai : "";
  const tampil = urai(fokus)!;
  const diluar = (s: string) => (!!min && s < min) || (!!max && s > max);

  function bukaPanel() {
    if (disabled) return;
    setFokus(terpilih || (min && hari < min ? min : max && hari > max ? max : hari));
    setMode("hari");
    setBuka(true);
  }
  function ambil(s: string) {
    if (diluar(s)) return;
    pilih(s);
    setBuka(false);
    pemicu.current?.focus();
  }

  // Fokuskan tanggal aktif saat kalender dibuka atau digeser dengan keyboard.
  useEffect(() => {
    if (!buka || mode !== "hari") return;
    const t = requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-iso="${fokus}"]`)?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(t);
  }, [buka, mode, fokus]);

  function tombolHari(e: KeyboardEvent) {
    const langkah: Record<string, () => string> = {
      ArrowLeft: () => geser(fokus, -1),
      ArrowRight: () => geser(fokus, 1),
      ArrowUp: () => geser(fokus, -7),
      ArrowDown: () => geser(fokus, 7),
      PageUp: () => geserBulan(fokus, -1),
      PageDown: () => geserBulan(fokus, 1),
      Home: () => geser(fokus, -((new Date(`${fokus}T00:00:00Z`).getUTCDay() + 6) % 7)),
      End: () => geser(fokus, 6 - ((new Date(`${fokus}T00:00:00Z`).getUTCDay() + 6) % 7)),
    };
    const f = langkah[e.key];
    if (f) {
      e.preventDefault();
      setFokus(f());
    }
  }

  // Susunan hari: 6 baris x 7 kolom, mulai Senin.
  const awalBulan = new Date(Date.UTC(tampil.y, tampil.m, 1));
  const mundur = (awalBulan.getUTCDay() + 6) % 7;
  const sel = Array.from({ length: 42 }, (_, i) => geser(buatIso(tampil.y, tampil.m, 1), i - mundur));
  const dekade = Math.floor(tampil.y / 12) * 12;

  const judul = mode === "hari" ? `${BULAN[tampil.m]} ${tampil.y}` : mode === "bulan" ? String(tampil.y) : `${dekade} – ${dekade + 11}`;
  const maju = (arah: 1 | -1) => setFokus(mode === "hari" ? geserBulan(fokus, arah) : mode === "bulan" ? geserBulan(fokus, 12 * arah) : geserBulan(fokus, 144 * arah));

  return (
    <div className={cn("relative w-full", className)}>
      <input ref={refGabung} type="text" name={name} defaultValue={nilaiAwal} disabled={disabled} hidden readOnly tabIndex={-1} aria-hidden />
      <button
        ref={pemicu}
        id={id}
        type="button"
        name={name}
        disabled={disabled}
        role="combobox"
        aria-haspopup="dialog"
        aria-expanded={buka}
        aria-controls={idPanel}
        aria-label={aria["aria-label"]}
        aria-invalid={aria["aria-invalid"]}
        onClick={() => (buka ? setBuka(false) : bukaPanel())}
        onBlur={(e) => {
          if (!buka) onBlur?.({ target: e.target, type: "blur" });
        }}
        onKeyDown={(e) => {
          if (!buka && e.key === "ArrowDown") {
            e.preventDefault();
            bukaPanel();
          }
        }}
        className={gayaPemicu}
      >
        <span className={cn("min-w-0 flex-1 truncate", !terpilih && "text-neutral/70")}>{terpilih ? formatTampil(terpilih) : placeholder}</span>
        <Calendar className="h-4 w-4 shrink-0 text-neutral" aria-hidden />
      </button>
      <PanelMelayang id={idPanel} buka={buka} onTutup={() => setBuka(false)} jangkar={pemicu} lebarMin={296} label="Pilih tanggal">
        <div className="p-3" role="dialog" aria-label="Kalender">
          <div className="mb-2 flex items-center justify-between gap-1">
            <button type="button" onClick={() => maju(-1)} aria-label="Sebelumnya" className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral transition-colors hover:bg-muted hover:text-foreground pointer-coarse:h-11 pointer-coarse:w-11">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setMode(mode === "hari" ? "bulan" : mode === "bulan" ? "tahun" : "hari")}
              aria-live="polite"
              className="rounded-lg px-3 py-1.5 text-sm font-bold transition-colors hover:bg-muted pointer-coarse:py-2.5"
            >
              {judul}
            </button>
            <button type="button" onClick={() => maju(1)} aria-label="Berikutnya" className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral transition-colors hover:bg-muted hover:text-foreground pointer-coarse:h-11 pointer-coarse:w-11">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {mode === "hari" ? (
            <div ref={grid} onKeyDown={tombolHari}>
              <div className="grid grid-cols-7 text-center text-xs font-semibold text-neutral">
                {HARI.map((h) => (
                  <span key={h} className="py-1.5">
                    {h}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-0.5" role="grid">
                {sel.map((s) => {
                  const p = urai(s)!;
                  const dalam = p.m === tampil.m;
                  const dipilih = s === terpilih;
                  return (
                    <button
                      key={s}
                      type="button"
                      role="gridcell"
                      data-iso={s}
                      tabIndex={s === fokus ? 0 : -1}
                      disabled={diluar(s)}
                      aria-selected={dipilih}
                      aria-current={s === hari ? "date" : undefined}
                      aria-label={`${p.d} ${BULAN[p.m]} ${p.y}`}
                      onClick={() => ambil(s)}
                      className={cn(
                        "mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm tabular-nums transition-colors pointer-coarse:h-10 pointer-coarse:w-10",
                        dalam ? "text-foreground" : "text-neutral/50",
                        !dipilih && "hover:bg-muted",
                        s === hari && !dipilih && "font-bold text-primary ring-1 ring-primary/40",
                        dipilih && "bg-primary font-bold text-primary-foreground shadow-sm shadow-primary/30",
                        "disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
                      )}
                    >
                      {p.d}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : mode === "bulan" ? (
            <div className="grid grid-cols-3 gap-1.5 py-1">
              {BULAN_PENDEK.map((b, i) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => {
                    setFokus(geserBulan(fokus, i - tampil.m));
                    setMode("hari");
                  }}
                  className={cn("h-11 rounded-xl text-sm font-semibold transition-colors hover:bg-muted", i === tampil.m && "bg-primary text-primary-foreground hover:bg-primary")}
                >
                  {b}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5 py-1">
              {Array.from({ length: 12 }, (_, i) => dekade + i).map((th) => (
                <button
                  key={th}
                  type="button"
                  onClick={() => {
                    setFokus(geserBulan(fokus, (th - tampil.y) * 12));
                    setMode("bulan");
                  }}
                  className={cn("h-11 rounded-xl text-sm font-semibold tabular-nums transition-colors hover:bg-muted", th === tampil.y && "bg-primary text-primary-foreground hover:bg-primary")}
                >
                  {th}
                </button>
              ))}
            </div>
          )}

          <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
            <button
              type="button"
              disabled={!terpilih}
              onClick={() => {
                pilih("");
                setBuka(false);
                pemicu.current?.focus();
              }}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-neutral transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
            >
              Hapus
            </button>
            <button
              type="button"
              disabled={diluar(hari)}
              onClick={() => ambil(hari)}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 disabled:pointer-events-none disabled:opacity-40"
            >
              Hari ini
            </button>
          </div>
        </div>
      </PanelMelayang>
    </div>
  );
}
