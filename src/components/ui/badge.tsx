// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

const varianBadge = cva("inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", {
  variants: {
    nada: {
      sukses: "bg-success/10 text-success",
      peringatan: "bg-warning/20 text-warning-text",
      bahaya: "bg-danger/10 text-danger",
      info: "bg-primary/10 text-primary",
      netral: "bg-neutral/10 text-neutral",
    },
  },
  defaultVariants: { nada: "netral" },
});

export type NadaBadge = NonNullable<VariantProps<typeof varianBadge>["nada"]>;

export function Badge({
  className,
  nada,
  ...props
}: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof varianBadge>) {
  return <span className={cn(varianBadge({ nada }), className)} {...props} />;
}
