// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { wajibSesi } from "@/lib/auth/session";
import { gagal, sukses } from "@/lib/utils/api-response";

export const dynamic = "force-dynamic";

/** GET /api/v1/auth/me -> pengguna yang sedang login (dibaca ulang dari database). */
export async function GET() {
  try {
    const pengguna = await wajibSesi();
    return sukses({ id: pengguna.id, nama: pengguna.nama, username: pengguna.username, peran: pengguna.peran });
  } catch (error) {
    return gagal(error);
  }
}
