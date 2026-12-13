import type { Metadata, Viewport } from "next";
import { MiniApp } from "@/components/MiniApp";
import { defaultLocale, getDictionary } from "@/lib/i18n";

const { miniApp } = getDictionary(defaultLocale);

export const metadata: Metadata = {
  title: miniApp.metaTitle,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FBF7F0",
};

/**
 * Telegram Mini App. Pagina în sine nu conține date: le cere de la server abia după ce
 * Telegram îi dă initData semnat, iar serverul verifică semnătura (vezi /api/tg/*).
 */
export default function TelegramMiniAppPage() {
  return <MiniApp copy={miniApp} />;
}
