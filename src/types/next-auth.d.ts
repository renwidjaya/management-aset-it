// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { DefaultSession } from "next-auth";
import type { Peran } from "@/types";

declare module "next-auth" {
  interface User {
    username: string;
    peran: Peran;
  }
  interface Session {
    user: { id: string; username: string; peran: Peran } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    uid?: number;
    username?: string;
    peran?: Peran;
  }
}
