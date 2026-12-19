import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Fraunces, Nunito } from "next/font/google";
import type { ReactNode } from "react";
import { defaultLocale, getDictionary } from "@/lib/i18n";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const body = Nunito({
  subsets: ["latin", "latin-ext"],
  variable: "--font-body",
  display: "swap",
});

const dictionary = getDictionary(defaultLocale);

export const metadata: Metadata = {
  title: dictionary.meta.title,
  description: dictionary.meta.description,
  applicationName: dictionary.meta.siteName,
  openGraph: {
    title: dictionary.meta.title,
    description: dictionary.meta.description,
    siteName: dictionary.meta.siteName,
    locale: "ro_RO",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#FBF7F0",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Paginile se generează la fiecare cerere: doar așa primesc scripturile nonce-ul din CSP (vezi proxy.ts).
  await connection();
  return (
    <html lang={dictionary.locale} className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
