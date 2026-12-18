// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import Link from "next/link";
import { varianTombol } from "@/components/ui/button";

export default function TidakDitemukan() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-3 py-24 text-center">
      <p className="text-5xl font-semibold text-primary">404</p>
      <h1 className="text-xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="text-sm text-neutral">Alamat yang Anda buka tidak tersedia atau sudah dipindahkan.</p>
      <Link href="/dashboard" className={varianTombol()}>
        Kembali ke Dashboard
      </Link>
    </div>
  );
}
