// @copy right
// @renwidjaya
// www.renwidjaya.my.id

import "@fontsource-variable/plus-jakarta-sans";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import { Toaster } from "@/components/shared/toast";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Aset IT · Bank Panin", template: "%s | Aset IT" },
  description: "Sistem informasi manajemen aset IT berbasis web.",
  icons: { icon: "/images/favicon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f4ef" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1320" },
  ],
};

// Dijalankan sebelum halaman tampil agar tidak berkedip terang saat tema gelap dipilih.
const SKRIP_TEMA = `try{var t=localStorage.getItem("aset:tema");var g=t?t==="gelap":window.matchMedia("(prefers-color-scheme: dark)").matches;if(g)document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <Script id="skrip-tema" strategy="beforeInteractive">
          {SKRIP_TEMA}
        </Script>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
