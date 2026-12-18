// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { ReactNode } from "react";

/** Template dibuat ulang setiap pindah halaman, sehingga isi halaman selalu masuk dengan animasi halus. */
export default function TemplateDasbor({ children }: { children: ReactNode }) {
  return <div className="animate-masuk">{children}</div>;
}
