// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { signOut } from "@/lib/auth";
import { wajibSesi } from "@/lib/auth/session";
import { gagal, sukses } from "@/lib/utils/api-response";
import { catatLogout } from "@/server/services/auth.service";

export const dynamic = "force-dynamic";

/** POST /api/v1/auth/logout */
export async function POST(request: Request) {
  try {
    const pengguna = await wajibSesi();
    await catatLogout(pengguna, request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null);
    await signOut({ redirect: false });
    return sukses({ pesan: "Logout berhasil." });
  } catch (error) {
    return gagal(error);
  }
}
