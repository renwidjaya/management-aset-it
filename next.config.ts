// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import type { NextConfig } from "next";

const produksi = process.env.NODE_ENV === "production";

// Next.js menyisipkan skrip inline untuk hidrasi, jadi script-src memerlukan 'unsafe-inline'
// (tanpa nonce). Sisanya dikunci ke origin sendiri; pengembangan butuh 'unsafe-eval' untuk HMR.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${produksi ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const headerKeamanan = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(produksi ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // PDFKit membaca berkas font (.afm) dari node_modules saat runtime, jadi tidak boleh di-bundle.
  serverExternalPackages: ["pdfkit"],
  // Semua halaman aplikasi dinamis (login + data MySQL langsung), jadi Cache Components
  // dan partial prefetching bawaan scaffold dimatikan.
  async headers() {
    return [{ source: "/:path*", headers: headerKeamanan }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
