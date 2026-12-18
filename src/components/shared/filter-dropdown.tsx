// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Select } from "@/components/ui/input";

interface FilterDropdownProps {
  nama: string;
  label: string;
  opsi: { nilai: string; label: string }[];
}

/** Filter berbentuk dropdown yang menyimpan pilihan di URL. */
export function FilterDropdown({ nama, label, opsi }: FilterDropdownProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  return (
    <Select
      aria-label={label}
      value={params.get(nama) ?? ""}
      className="w-full sm:w-48"
      onChange={(e) => {
        const baru = new URLSearchParams(params.toString());
        if (e.target.value) baru.set(nama, e.target.value);
        else baru.delete(nama);
        baru.delete("halaman");
        router.replace(`${pathname}?${baru.toString()}`);
      }}
    >
      <option value="">{label}: Semua</option>
      {opsi.map((o) => (
        <option key={o.nilai} value={o.nilai}>
          {o.label}
        </option>
      ))}
    </Select>
  );
}
