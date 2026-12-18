// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "server-only";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "@/lib/auth/auth.config";
import { skemaLogin } from "@/lib/validations/auth";
import { AkunTerkunciError, KredensialSalahError, verifikasiKredensial } from "@/server/services/auth.service";

/** Kode ini dibaca action/route login untuk menentukan pesan ke pengguna. */
export class LoginTerkunci extends CredentialsSignin {
  code = "terkunci";
}
export class LoginGagal extends CredentialsSignin {
  code = "kredensial_salah";
}

function ambilIp(request: Request): string | null {
  const xff = request.headers.get("x-forwarded-for");
  return xff?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || null;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { username: {}, password: {} },
      async authorize(kredensial, request) {
        const hasil = skemaLogin.safeParse(kredensial);
        if (!hasil.success) throw new LoginGagal();
        try {
          const pengguna = await verifikasiKredensial({ ...hasil.data, alamatIp: ambilIp(request) });
          return { id: String(pengguna.id), name: pengguna.nama, username: pengguna.username, peran: pengguna.peran };
        } catch (error) {
          if (error instanceof AkunTerkunciError) throw new LoginTerkunci();
          if (error instanceof KredensialSalahError) throw new LoginGagal();
          throw error; // kesalahan sistem (mis. database) -> ditangani sebagai error server
        }
      },
    }),
  ],
});
