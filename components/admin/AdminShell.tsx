import Link from "next/link";
import { signOut } from "@/app/admin/actions";
import type { AdminCopy } from "@/content/types";
import { BrandMark } from "../BrandMark";

export function AdminShell({
  siteName,
  copy,
  userEmail,
  children,
}: {
  siteName: string;
  copy: AdminCopy;
  userEmail?: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="admin-header">
        <div className="container admin-header__inner">
          <Link href="/admin" className="brand">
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
                <button type="submit" className="btn btn--ghost btn--small">
                  {copy.logout}
                </button>
              </form>
            )}
          </div>
        </div>
      </header>
      <main className="admin-main" id="continut">
        <div className="container">{children}</div>
      </main>
    </>
  );
}
