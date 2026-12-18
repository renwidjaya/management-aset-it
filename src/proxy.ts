// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth/auth.config";
import { originDiizinkan } from "@/lib/utils/origin";

const { auth } = NextAuth(authConfig);

const PATH_PUBLIK = ["/login", "/api/auth", "/api/v1/health", "/api/v1/auth/login"];

const METODE_UBAH = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Lapisan pertama (cepat): memeriksa ada tidaknya cookie sesi yang valid.
 * BUKAN pengganti otorisasi: setiap halaman, action, dan route handler tetap
 * memverifikasi sesi dan izin ke database (lihat lib/auth/session.ts dan server/permissions).
 */
export default auth((req) => {
  const { pathname, search } = req.nextUrl;

  // Perlindungan CSRF untuk REST: cookie sesi ikut terkirim otomatis oleh peramban, jadi permintaan
  // pengubah data dari origin lain ditolak. Server action Next.js punya pemeriksaan origin sendiri.
  if (pathname.startsWith("/api/v1/") && METODE_UBAH.has(req.method)) {
    const ok = originDiizinkan(req.headers.get("origin"), [req.headers.get("host"), req.headers.get("x-forwarded-host")]);
    if (!ok) {
      return NextResponse.json({ sukses: false, error: { kode: "DILARANG", pesan: "Origin permintaan tidak diizinkan." } }, { status: 403 });
    }
  }

  const publik = PATH_PUBLIK.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (req.auth || publik) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { sukses: false, error: { kode: "TIDAK_TERAUTENTIKASI", pesan: "Anda harus login terlebih dahulu." } },
      { status: 401 },
    );
  }
  const tujuan = new URL("/login", req.nextUrl.origin);
  if (pathname !== "/") tujuan.searchParams.set("callbackUrl", `${pathname}${search}`);
  return NextResponse.redirect(tujuan);
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|images/|favicon.ico).*)"],
};
