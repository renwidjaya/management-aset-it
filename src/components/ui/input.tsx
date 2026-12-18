// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import { gayaInputDasar } from "@/components/ui/gaya-input";
import { cn } from "@/lib/utils/cn";

const dasar = gayaInputDasar;

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(dasar, "h-10 pointer-coarse:h-11", className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(dasar, "min-h-24 py-2.5", className)} {...props} />;
}

export { Select } from "@/components/ui/select";
