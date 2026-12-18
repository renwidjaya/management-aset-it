// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { useLayoutEffect, useRef, useState, type Ref } from "react";
import { gayaInputDasar } from "@/components/ui/gaya-input";
import { useNilaiPilihan, type PeristiwaPilihan } from "@/components/ui/pakai-nilai-pilihan";
import { cn } from "@/lib/utils/cn";

/** "1000000.5" -> "1.000.000,5" (titik ribuan, koma desimal). */
function tampilkan(raw: string): string {
  if (!raw) return "";
  const [bulat, desimal] = raw.split(".");
  const ribuan = (bulat || "0").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return desimal === undefined ? ribuan : `${ribuan},${desimal}`;
}

/** Teks ketikan -> nilai mentah "1000000.5" (maksimal `desimal` angka di belakang koma). */
function bersihkan(teks: string, desimal: number): { raw: string; koma: boolean } {
  const koma = teks.includes(",");
  const [kiri, ...sisa] = teks.split(",");
  const bulat = kiri.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  const belakang = sisa.join("").replace(/\D/g, "").slice(0, desimal);
  if (!bulat && !belakang && !koma) return { raw: "", koma };
  return { raw: koma ? `${bulat || "0"}.${belakang}` : bulat, koma };
}

/** Nilai mentah tanpa titik desimal menggantung ("12." -> "12"), dipakai sebagai nilai yang dikirim. */
const nilaiKirim = (raw: string) => (raw.endsWith(".") ? raw.slice(0, -1) : raw);

export interface InputRupiahProps {
  id?: string;
  name?: string;
  value?: string | number;
  defaultValue?: string | number;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  /** Jumlah angka maksimum di belakang koma (bawaan 2). */
  desimal?: number;
  "aria-label"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  onChange?: (e: PeristiwaPilihan) => unknown;
  onBlur?: (e: { target: unknown; type?: string }) => unknown;
  ref?: Ref<HTMLInputElement>;
}

/**
 * Kolom nominal rupiah: tampil dengan pemisah ribuan titik dan desimal koma (mis. 1.000.000,50),
 * sedangkan nilai yang dikirim/dibaca form berupa angka biasa ("1000000.5"). Bisa langsung
 * di-spread dari register() react-hook-form atau dipakai di form biasa lewat name/defaultValue.
 */
export function InputRupiah({ id, name, value, defaultValue, disabled, className, placeholder = "0", desimal = 2, onChange, onBlur, ref, ...aria }: InputRupiahProps) {
  const visual = useRef<HTMLInputElement>(null);
  const { nilai, pilih, refGabung, nilaiAwal, input } = useNilaiPilihan({ value, defaultValue, ref, onChange, fokusKe: visual });
  const [teks, setTeks] = useState(() => tampilkan(nilaiAwal));
  const [nilaiTerakhir, setNilaiTerakhir] = useState(nilai);
  const caret = useRef<number | null>(null);

  // Nilai yang berubah dari luar (reset/setValue) menggantikan tampilan; ketikan sendiri tidak.
  if (nilai !== nilaiTerakhir) {
    setNilaiTerakhir(nilai);
    if (nilaiKirim(bersihkan(teks, desimal).raw) !== nilai) setTeks(tampilkan(nilai));
  }

  // Pertahankan posisi kursor setelah teks diformat ulang.
  useLayoutEffect(() => {
    const el = visual.current;
    if (el && caret.current !== null && document.activeElement === el) {
      el.setSelectionRange(caret.current, caret.current);
    }
    caret.current = null;
  }, [teks]);

  function ketik(masuk: string, posisi: number) {
    const { raw } = bersihkan(masuk, desimal);
    const baru = tampilkan(raw);
    const penting = masuk.slice(0, posisi).replace(/[^\d,]/g, "").length;
    let n = 0;
    let p = 0;
    while (p < baru.length && n < penting) {
      if (/[\d,]/.test(baru[p])) n += 1;
      p += 1;
    }
    caret.current = p;
    setTeks(baru);
    setNilaiTerakhir(nilaiKirim(raw));
    pilih(nilaiKirim(raw));
  }

  return (
    <div className={cn("relative w-full", className)}>
      <input ref={refGabung} type="text" name={name} defaultValue={nilaiAwal} disabled={disabled} hidden readOnly tabIndex={-1} aria-hidden />
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-neutral pointer-coarse:text-base" aria-hidden>
        Rp
      </span>
      <input
        ref={visual}
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={teks}
        disabled={disabled}
        placeholder={placeholder}
        aria-label={aria["aria-label"]}
        aria-invalid={aria["aria-invalid"]}
        onChange={(e) => ketik(e.target.value, e.target.selectionStart ?? e.target.value.length)}
        onBlur={() => onBlur?.({ target: input.current, type: "blur" })}
        className={cn(gayaInputDasar, "h-10 pl-10 tabular-nums pointer-coarse:h-11")}
      />
    </div>
  );
}
