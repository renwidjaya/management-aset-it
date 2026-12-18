// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { ReactNode } from "react";

interface FormFieldProps {
  label: string;
  htmlFor: string;
  galat?: string;
  petunjuk?: string;
  wajib?: boolean;
  children: ReactNode;
}

export function FormField({ label, htmlFor, galat, petunjuk, wajib, children }: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold">
        {label}
        {wajib ? <span className="ml-0.5 text-danger" aria-hidden>*</span> : null}
      </label>
      {children}
      {petunjuk && !galat ? <p className="text-xs text-neutral">{petunjuk}</p> : null}
      {galat ? (
        <p role="alert" className="text-xs text-danger">
          {galat}
        </p>
      ) : null}
    </div>
  );
}
