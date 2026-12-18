// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormGantiPassword } from "@/features/profil/components/form-ganti-password";
import { wajibIzinHalaman } from "@/server/permissions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pengaturan" };

export default async function HalamanPengaturan() {
  const sesi = await wajibIzinHalaman("pengaturan.profil");
  return (
    <>
      <PageHeader judul="Pengaturan" deskripsi="Profil akun dan keamanan." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Profil</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-border text-sm">
              <div className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-3">
                <dt className="text-neutral">Nama</dt>
                <dd className="sm:col-span-2">{sesi.nama}</dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-3">
                <dt className="text-neutral">Username</dt>
                <dd className="sm:col-span-2">{sesi.username}</dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-3">
                <dt className="text-neutral">Peran</dt>
                <dd className="sm:col-span-2">
                  <StatusBadge status={sesi.peran} />
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-neutral">Nama, username, dan peran diubah oleh Admin di menu Pengguna.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Ganti kata sandi</CardTitle>
          </CardHeader>
          <CardContent>
            <FormGantiPassword username={sesi.username} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
