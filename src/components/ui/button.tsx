// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export const varianTombol = cva(
  "inline-flex select-none items-center whitespace-nowrap justify-center gap-2 rounded-xl text-sm font-semibold transition-all duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      varian: {
        utama: "bg-primary text-primary-foreground shadow-sm shadow-primary/30 hover:-translate-y-px hover:shadow-md hover:shadow-primary/30 hover:brightness-110",
        garis: "border border-border bg-card text-foreground hover:-translate-y-px hover:bg-muted hover:shadow-sm",
        bahaya: "bg-danger text-primary-foreground shadow-sm hover:-translate-y-px hover:brightness-110",
        sukses: "bg-success text-primary-foreground shadow-sm hover:-translate-y-px hover:brightness-110",
        hantu: "text-foreground hover:bg-muted",
      },
      ukuran: {
        sm: "h-8 px-3.5 pointer-coarse:h-10",
        md: "h-10 px-5 pointer-coarse:h-11",
        ikon: "h-10 w-10 pointer-coarse:h-11 pointer-coarse:w-11",
      },
    },
    defaultVariants: { varian: "utama", ukuran: "md" },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof varianTombol> {}

export function Button({ className, varian, ukuran, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={cn(varianTombol({ varian, ukuran }), className)} {...props} />;
}
