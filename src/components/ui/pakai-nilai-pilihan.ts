// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { useCallback, useEffect, useRef, useState, type Ref, type RefObject } from "react";

/** Bentuk "peristiwa" yang diteruskan ke onChange/onBlur (cocok dengan register() react-hook-form). */
export interface PeristiwaPilihan {
  target: HTMLInputElement;
  type: string;
}

interface Opsi {
  value?: string | number | readonly string[];
  defaultValue?: string | number | readonly string[];
  ref?: Ref<HTMLInputElement>;
  onChange?: (e: PeristiwaPilihan) => unknown;
  /** Elemen yang menerima fokus saat form meminta fokus ke kolom ini (mis. saat validasi gagal). */
  fokusKe: RefObject<HTMLElement | null>;
}

function aturRef(ref: Ref<HTMLInputElement> | undefined, el: HTMLInputElement | null) {
  if (typeof ref === "function") ref(el);
  else if (ref) (ref as { current: HTMLInputElement | null }).current = el;
}

const penyetelAsli = () => Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!;

/**
 * Select dan pemilih tanggal kustom tetap berperilaku seperti kolom isian biasa: nilainya disimpan
 * di sebuah <input> tersembunyi (ikut terkirim bersama form, dibaca/diisi oleh react-hook-form lewat
 * ref), sedangkan tampilannya dikendalikan komponen. Mendukung mode terkendali (value) maupun tidak.
 */
export function useNilaiPilihan({ value, defaultValue, ref, onChange, fokusKe }: Opsi) {
  const [nilai, setNilai] = useState(String(value ?? defaultValue ?? ""));
  const [nilaiSebelumnya, setNilaiSebelumnya] = useState(value);
  if (value !== nilaiSebelumnya) {
    setNilaiSebelumnya(value);
    setNilai(String(value ?? ""));
  }

  const input = useRef<HTMLInputElement | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  const refGabung = useCallback(
    (el: HTMLInputElement | null) => {
      input.current = el;
      if (el) {
        // Nilai yang diisi dari luar (default/reset react-hook-form) ikut memperbarui tampilan.
        Object.defineProperty(el, "value", {
          configurable: true,
          get: () => penyetelAsli().get!.call(el) as string,
          set: (v: unknown) => {
            penyetelAsli().set!.call(el, String(v ?? ""));
            setNilai(String(v ?? ""));
          },
        });
        el.focus = () => fokusKe.current?.focus();
      }
      aturRef(ref, el);
    },
    [ref, fokusKe],
  );

  const pilih = useCallback((v: string) => {
    const el = input.current;
    if (!el) return;
    el.value = v;
    onChangeRef.current?.({ target: el, type: "change" });
  }, []);

  return { nilai, pilih, refGabung, nilaiAwal: String(value ?? defaultValue ?? ""), input };
}
