import Link from "next/link";
import { signOut } from "@/app/admin/actions";
import type { AdminCopy } from "@/content/types";
import { BrandMark } from "../BrandMark";

export type AdminSection = "crm" | "requests" | "invoices";

export function AdminShell({
  siteName,
  copy,
  userEmail,
  active,
  children,
}: {
  siteName: string;
  copy: AdminCopy;
  userEmail?: string;
  /** Secțiunea deschisă; fără ea (pagina de logare) meniul nu apare. */
  active?: AdminSection;
  children: React.ReactNode;
}) {
  const sections: { key: AdminSection; href: string; label: string }[] = [
    { key: "crm", href: "/admin/crm", label: copy.nav.crm },
    { key: "requests", href: "/admin", label: copy.nav.requests },
    { key: "invoices", href: "/admin/facturi", label: copy.nav.invoices },
  ];

  return (
    <>
      <header className="admin-header">
        <div className="container admin-header__inner">
          <Link href="/admin/crm" className="brand">
            <BrandMark />
            <span>
              {siteName} <span className="admin-header__suffix">· {copy.brandSuffix}</span>
            </span>
          </Link>
          <div className="admin-header__actions">
            <Link href="/" className="admin-link">
              {copy.backToSite}
            </Link>
            {userEmail && (
              <form action={signOut} className="admin-header__logout">
                <span className="admin-header__user">{userEmail}</span>
                <Link href="/admin/parola" className="admin-link">
                  {copy.password.link}
                </Link>
                <button type="submit" className="btn btn--ghost btn--small">
                  {copy.logout}
                </button>
              </form>
            )}
          </div>
        </div>
        {active && (
          <nav className="container admin-nav" aria-label={copy.nav.label}>
            {sections.map((section) => (
              <Link
                key={section.key}
                href={section.href}
                className="admin-nav__link"
                aria-current={active === section.key ? "page" : undefined}
              >
                {section.label}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <main className="admin-main" id="continut">
        <div className="container">{children}</div>
      </main>
    </>
  );
}
