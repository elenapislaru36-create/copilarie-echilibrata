import type { Metadata } from "next";
import { defaultLocale, getDictionary } from "@/lib/i18n";

const { admin } = getDictionary(defaultLocale);

/** Paginile admin depind mereu de sesiune: niciodată generate static sau din cache. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: admin.metaTitle,
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin">{children}</div>;
}
