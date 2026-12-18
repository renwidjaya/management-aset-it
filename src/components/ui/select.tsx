// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { Children, Fragment, isValidElement, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { Badge, type NadaBadge } from "@/components/ui/badge";
import { gayaPemicu } from "@/components/ui/gaya-input";
import { PanelMelayang } from "@/components/ui/panel-melayang";
import { useNilaiPilihan, type PeristiwaPilihan } from "@/components/ui/pakai-nilai-pilihan";
import { cn } from "@/lib/utils/cn";

interface Pilihan {
  nilai: string;
  label: string;
  nonaktif: boolean;
  /** Penanda status berwarna di sebelah label (dari atribut data-badge pada <option>). */
  badge?: string;
  nada?: NadaBadge;
}

function teks(node: ReactNode): string {
  return Children.toArray(node)
    .map((n) => {
      if (typeof n === "string" || typeof n === "number") return String(n);
      if (isValidElement<{ children?: ReactNode }>(n)) return teks(n.props.children);
      return "";
    })
    .join("");
}

/** Membaca daftar <option> dari children (mendukung array dan fragment). */
function bacaPilihan(children: ReactNode): Pilihan[] {
  const hasil: Pilihan[] = [];
  Children.forEach(children, (c) => {
    if (!isValidElement<{ value?: string | number; disabled?: boolean; children?: ReactNode; "data-badge"?: string; "data-nada"?: NadaBadge }>(c)) return;
    if (c.type === Fragment) {
      hasil.push(...bacaPilihan(c.props.children));
      return;
    }
    const label = teks(c.props.children);
    hasil.push({ nilai: String(c.props.value ?? label), label, nonaktif: !!c.props.disabled, badge: c.props["data-badge"], nada: c.props["data-nada"] });
  });
  return hasil;
}

export interface SelectProps {
  id?: string;
  name?: string;
  value?: string | number;
  defaultValue?: string | number;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  /** Tampilkan kolom cari. Bawaan: otomatis bila pilihan lebih dari 7. */
  cari?: boolean;
  onChange?: (e: PeristiwaPilihan) => unknown;
  onBlur?: (e: { target: unknown; type?: string }) => unknown;
  ref?: Ref<HTMLInputElement>;
  /** Isi dengan elemen <option>, sama seperti <select> biasa. */
  children?: ReactNode;
}

/**
 * Pengganti <select> dengan tampilan sendiri dan kolom cari (otomatis muncul untuk daftar panjang).
 * Bentuk pakainya sama dengan <select>: children <option>, name, defaultValue/value, onChange,
 * dan bisa langsung di-spread dari register() react-hook-form.
 */
export function Select({ id, name, value, defaultValue, disabled, className, cari, onChange, onBlur, ref, children, ...aria }: SelectProps) {
  const pemicu = useRef<HTMLButtonElement>(null);
  const daftarRef = useRef<HTMLUListElement>(null);
  const cariRef = useRef<HTMLInputElement>(null);
  const panelFokus = useRef<HTMLDivElement>(null);
  const idDaftar = useId();
  const [buka, setBuka] = useState(false);
  const [kata, setKata] = useState("");
  const [aktif, setAktif] = useState(0);

  const { nilai, pilih, refGabung, nilaiAwal } = useNilaiPilihan({ value, defaultValue, ref, onChange, fokusKe: pemicu });
  const semua = useMemo(() => bacaPilihan(children), [children]);
  const adaCari = cari ?? semua.length > 7;
  const tampil = useMemo(() => {
    const k = kata.trim().toLowerCase();
    return k ? semua.filter((p) => p.label.toLowerCase().includes(k)) : semua;
  }, [semua, kata]);

  const terpilih = semua.find((p) => p.nilai === nilai);
  const kosong = !terpilih || terpilih.nilai === "";

  function bukaPanel() {
    if (disabled) return;
    setKata("");
    const i = tampil.findIndex((p) => p.nilai === nilai);
    setAktif(i >= 0 ? i : 0);
    setBuka(true);
  }
  function tutup() {
    setBuka(false);
  }
  function ambil(p: Pilihan | undefined) {
    if (!p || p.nonaktif) return;
    pilih(p.nilai);
    tutup();
    pemicu.current?.focus();
  }

  // Fokus ke kolom cari (atau panel) saat terbuka.
  useEffect(() => {
    if (!buka) return;
    const t = requestAnimationFrame(() => (adaCari ? cariRef.current : panelFokus.current)?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(t);
  }, [buka, adaCari]);

  // Pilihan aktif selalu terlihat.
  useEffect(() => {
    if (!buka) return;
    daftarRef.current?.querySelector<HTMLElement>(`[data-i="${aktif}"]`)?.scrollIntoView({ block: "nearest" });
  }, [aktif, buka]);

  function tombolPanel(e: KeyboardEvent) {
    const n = tampil.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAktif((a) => (n ? (a + 1) % n : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setAktif((a) => (n ? (a - 1 + n) % n : 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setAktif(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setAktif(Math.max(0, n - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      ambil(tampil[aktif]);
    } else if (e.key === "Tab") {
      tutup();
    }
  }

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
        aria-haspopup="listbox"
        aria-expanded={buka}
        aria-controls={buka ? idDaftar : undefined}
        aria-label={aria["aria-label"]}
        aria-invalid={aria["aria-invalid"]}
        onClick={() => (buka ? tutup() : bukaPanel())}
        onBlur={(e) => {
          if (!buka) onBlur?.({ target: e.target, type: "blur" });
        }}
        onKeyDown={(e) => {
          if (!buka && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            bukaPanel();
          }
        }}
        className={gayaPemicu}
      >
        <span className={cn("min-w-0 flex-1 truncate", kosong && terpilih?.nilai === "" && "text-neutral")}>{terpilih ? terpilih.label : ""}</span>
        {terpilih?.badge ? <Badge nada={terpilih.nada}>{terpilih.badge}</Badge> : null}
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-neutral transition-transform", buka && "rotate-180")} aria-hidden />
      </button>
      <PanelMelayang buka={buka} onTutup={tutup} jangkar={pemicu} label="Pilihan" lebarMin={200}>
        <div ref={panelFokus} tabIndex={-1} onKeyDown={tombolPanel} className="flex min-h-0 flex-1 flex-col outline-none">
          {adaCari ? (
            <div className="relative border-b border-border p-2">
              <Search className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral" aria-hidden />
              <input
                ref={cariRef}
                type="search"
                value={kata}
                onChange={(e) => {
                  setKata(e.target.value);
                  setAktif(0);
                }}
                placeholder="Cari..."
                aria-label="Cari pilihan"
                aria-controls={idDaftar}
                autoComplete="off"
                className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm pointer-coarse:text-base focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
              />
            </div>
          ) : null}
          <ul ref={daftarRef} id={idDaftar} role="listbox" className="min-h-0 flex-1 overflow-y-auto p-1.5">
            {tampil.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-neutral">Tidak ada hasil untuk &ldquo;{kata}&rdquo;</li>
            ) : (
              tampil.map((p, i) => {
                const dipilih = p.nilai === nilai;
                return (
                  <li
                    key={`${p.nilai}-${i}`}
                    data-i={i}
                    role="option"
                    aria-selected={dipilih}
                    aria-disabled={p.nonaktif || undefined}
                    onMouseEnter={() => setAktif(i)}
                    onClick={() => ambil(p)}
                    className={cn(
                      "flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm pointer-coarse:min-h-11",
                      i === aktif && "bg-muted",
                      dipilih && "font-semibold text-primary",
                      p.nilai === "" && !dipilih && "text-neutral",
                      p.nonaktif && "cursor-not-allowed opacity-50",
                    )}
                  >
                    <span className="min-w-0 flex-1 wrap-break-word">{p.label}</span>
                    {p.badge ? <Badge nada={p.nada}>{p.badge}</Badge> : null}
                    {dipilih ? <Check className="h-4 w-4 shrink-0" aria-hidden /> : null}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </PanelMelayang>
    </div>
  );
}
