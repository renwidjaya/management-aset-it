// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import { sukses } from "@/lib/utils/api-response";
import { bacaBadanJson, bungkusRoute } from "@/lib/utils/route";
import { skemaGantiPassword } from "@/lib/validations/profil";
import { wajibIzin } from "@/server/permissions";
import { gantiPasswordSendiri } from "@/server/services/profil.service";

export const dynamic = "force-dynamic";

/** POST /api/v1/profil/password { passwordLama, passwordBaru, konfirmasi } */
export function POST(request: Request) {
  return bungkusRoute(async () => {
    const aktor = await wajibIzin("pengaturan.profil");
    await gantiPasswordSendiri(aktor, skemaGantiPassword.parse(await bacaBadanJson(request)));
    return sukses({ pesan: "Kata sandi berhasil diganti." });
  });
}
