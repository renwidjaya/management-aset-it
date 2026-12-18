// @copy right
// @renwidjaya
// www.renwidjaya.my.id

/** Gaya dasar bersama untuk Input, Textarea, Select, dan pemilih tanggal. */
export const gayaInputDasar =
  "w-full rounded-xl border border-border bg-card px-3.5 text-sm text-foreground pointer-coarse:text-base transition-shadow placeholder:text-neutral/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-danger";

/** Gaya tombol pemicu (Select/tanggal) yang tampil seperti kolom isian. */
export const gayaPemicu = `${gayaInputDasar} flex h-10 items-center justify-between gap-2 text-left pointer-coarse:h-11 hover:border-neutral/50 aria-expanded:border-primary aria-expanded:ring-4 aria-expanded:ring-primary/20`;
