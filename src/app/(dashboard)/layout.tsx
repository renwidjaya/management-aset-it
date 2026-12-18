// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layouts/dashboard-shell";
import { wajibLogin } from "@/lib/auth/session";
import { bolehkah } from "@/server/permissions/matriks";
import { jumlahMenunggu } from "@/server/services/dashboard.service";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const pengguna = await wajibLogin();
  // Lonceng di header: jumlah pengajuan yang menunggu keputusan (hanya untuk yang berwenang memutuskan)
  const menunggu = bolehkah(pengguna.peran, "persetujuan.putuskan") ? await jumlahMenunggu() : 0;
  return (
    <DashboardShell pengguna={pengguna} jumlahNotifikasi={menunggu}>
      {children}
    </DashboardShell>
  );
}
