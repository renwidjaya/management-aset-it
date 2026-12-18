// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { NextAuthConfig } from "next-auth";

/**
 * Konfigurasi Auth.js tanpa akses database. Dipakai oleh proxy.ts (cek cepat
 * cookie sesi) dan diperluas di index.ts dengan provider Credentials.
 */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 }, // satu hari kerja
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.uid = Number(user.id);
        token.username = user.username;
        token.peran = user.peran;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = String(token.uid ?? "");
      session.user.username = token.username ?? "";
      if (token.peran) session.user.peran = token.peran;
      return session;
    },
  },
} satisfies NextAuthConfig;
