// @copy right
// @renwidjaya
// www.renwidjaya.my.id
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/shared/form-field";
import { tampilkanToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { skemaLogin, type NilaiLogin } from "@/lib/validations/auth";
import { masuk } from "@/server/actions/auth.actions";

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const router = useRouter();
  const [pesan, setPesan] = useState<string | null>(null);
  const [lihat, setLihat] = useState(false);
  const [berhasil, setBerhasil] = useState(false);
  const [goyang, setGoyang] = useState(0);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NilaiLogin>({ resolver: zodResolver(skemaLogin), defaultValues: { username: "", password: "" } });

  async function kirim(nilai: NilaiLogin) {
    setPesan(null);
    const hasil = await masuk({ ...nilai, callbackUrl });
    if (hasil.sukses) {
      setBerhasil(true);
      tampilkanToast("sukses", "Selamat datang kembali! Menyiapkan dashboard Anda...");
      // Beri waktu sebentar agar animasi sukses terlihat sebelum pindah halaman.
      setTimeout(() => {
        router.replace(hasil.tujuan ?? "/dashboard");
        router.refresh();
      }, 900);
      return;
    }
    const alasan = hasil.pesan ?? "Login gagal.";
    setPesan(alasan);
    setGoyang((n) => n + 1);
    tampilkanToast("bahaya", alasan);
  }

  return (
    <form onSubmit={handleSubmit(kirim, () => setGoyang((n) => n + 1))} noValidate className="relative space-y-4">
      <div key={goyang} className={goyang > 0 ? "animate-goyang space-y-4" : "space-y-4"}>
        {pesan ? (
          <div role="alert" className="animate-membesar rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
            {pesan}
          </div>
        ) : null}
        <FormField label="Username" htmlFor="username" galat={errors.username?.message} wajib>
          <Input id="username" autoComplete="username" autoFocus placeholder="mis. admin.cabang" aria-invalid={!!errors.username} disabled={berhasil} {...register("username")} />
        </FormField>
        <FormField label="Password" htmlFor="password" galat={errors.password?.message} wajib>
          <div className="relative">
            <Input
              id="password"
              type={lihat ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Kata sandi Anda"
              className="pr-11"
              aria-invalid={!!errors.password}
              disabled={berhasil}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setLihat((v) => !v)}
              aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-neutral transition-colors hover:bg-muted hover:text-foreground"
            >
              {lihat ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </FormField>
      </div>
      <Button type="submit" className="h-11 w-full text-[15px]" disabled={isSubmitting || berhasil}>
        {berhasil ? (
          <>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M5 12.5l4.5 4.5L19 7.5" strokeDasharray="24" strokeDashoffset="24" style={{ animation: "gambar-garis 0.4s ease forwards" }} />
            </svg>
            Berhasil masuk
          </>
        ) : isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Sebentar ya...
          </>
        ) : (
          "Masuk"
        )}
      </Button>
    </form>
  );
}
