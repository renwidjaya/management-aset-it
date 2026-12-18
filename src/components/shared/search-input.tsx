// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";

interface SearchInputProps {
  /** Nama parameter query. */
  nama?: string;
  placeholder?: string;
}

/** Kolom pencarian yang menyimpan kata kunci di URL (?q=...) dengan debounce. */
export function SearchInput({ nama = "q", placeholder = "Cari..." }: SearchInputProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [nilai, setNilai] = useState(params.get(nama) ?? "");
  const pertama = useRef(true);

  useEffect(() => {
    if (pertama.current) {
      pertama.current = false;
      return;
    }
    const timer = setTimeout(() => {
      const baru = new URLSearchParams(params.toString());
      if (nilai.trim()) baru.set(nama, nilai.trim());
      else baru.delete(nama);
      baru.delete("halaman");
      router.replace(`${pathname}?${baru.toString()}`);
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nilai]);

  return (
    <div className="relative w-full sm:max-w-xs">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral" aria-hidden />
      <Input
        type="search"
        value={nilai}
        onChange={(e) => setNilai(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="pl-9"
      />
    </div>
  );
}
