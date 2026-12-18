// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { ClipboardCheck, PackageSearch, ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { Logo } from "@/components/layouts/logo";
import { PengaturanTampilan } from "@/components/shared/pengaturan-tampilan";
import { LoginForm } from "@/features/auth/components/login-form";
import { ambilSesi } from "@/lib/auth/session";
import { sekarangWib } from "@/lib/utils/format";
import { amankanTujuan } from "@/lib/validations/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Masuk" };

function sapaan(): string {
  const jam = Number(sekarangWib().slice(11, 13));
  if (jam < 11) return "Selamat pagi";
  if (jam < 15) return "Selamat siang";
  if (jam < 18) return "Selamat sore";
  return "Selamat malam";
}

const POIN = [
  { ikon: PackageSearch, judul: "Aset selalu ketemu", teks: "Lihat siapa yang memegang, di mana letaknya, dan kondisinya." },
  { ikon: ClipboardCheck, judul: "Peminjaman tertib", teks: "Ajukan, setujui, dan kembalikan dengan jejak yang jelas." },
  { ikon: ShieldCheck, judul: "Aman dan tercatat", teks: "Setiap perubahan tersimpan rapi untuk keperluan audit." },
];

export default async function HalamanLogin({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl } = await searchParams;
  const tujuan = amankanTujuan(callbackUrl);
  if (await ambilSesi()) redirect(tujuan);

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Panel merek */}
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-[#2b59d9] via-[#2a62d6] to-[#0e9a82] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="animate-melayang-lambat absolute -left-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-2xl" />
        <div aria-hidden className="animate-melayang absolute -bottom-28 right-[-4rem] h-[26rem] w-[26rem] rounded-full bg-[#ffc83d]/20 blur-3xl" />
        <div aria-hidden className="animate-melayang absolute right-24 top-32 h-24 w-24 rotate-12 rounded-3xl border border-white/25 bg-white/10 backdrop-blur-sm [animation-delay:-2s]" />
        <div aria-hidden className="animate-melayang-lambat absolute bottom-40 left-20 h-14 w-14 rounded-2xl border border-white/25 bg-white/10 backdrop-blur-sm [animation-delay:-5s]" />

        <div className="relative animate-masuk-kiri">
          <Logo tinggi={48} terang animasi />
        </div>

        <div className="relative max-w-lg space-y-8">
          <div className="space-y-3">
            <h2 className="animate-masuk text-4xl font-extrabold leading-tight tracking-tight [animation-delay:150ms]">
              Semua aset IT cabang,
              <br />
              rapi dalam satu tempat.
            </h2>
            <p className="animate-masuk text-base text-white/80 [animation-delay:250ms]">Dari laptop sampai printer, pantau dengan tenang dan kerjakan dengan lebih ringan.</p>
          </div>
          <ul className="space-y-4">
            {POIN.map(({ ikon: Ikon, judul, teks }, i) => (
              <li key={judul} className="urut flex gap-4" style={{ "--urut": i + 5 } as React.CSSProperties}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
                  <Ikon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="font-bold">{judul}</p>
                  <p className="text-sm text-white/75">{teks}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative animate-muncul text-xs text-white/60 [animation-delay:900ms]">© {new Date().getFullYear()} Aset IT · Bank Panin</p>
      </section>

      {/* Panel form */}
      <section className="relative flex items-center justify-center p-6 sm:p-10">
        <PengaturanTampilan className="absolute right-4 top-4" />
        <div className="w-full max-w-sm">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo tinggi={52} animasi />
          </div>
          <div className="animate-masuk space-y-1.5">
            <p className="text-sm font-bold text-primary">{sapaan()}!</p>
            <h1 className="text-3xl font-extrabold tracking-tight">Silakan masuk dulu</h1>
            <p className="text-sm text-neutral">Pakai akun yang diberikan Admin cabang Anda.</p>
          </div>
          <div className="animate-masuk mt-8 [animation-delay:120ms]">
            <LoginForm callbackUrl={callbackUrl} />
          </div>
          <p className="animate-muncul mt-8 text-center text-xs text-neutral [animation-delay:600ms]">Lupa kata sandi? Hubungi Admin untuk dibantu mengaturnya ulang.</p>
        </div>
      </section>
    </main>
  );
}
