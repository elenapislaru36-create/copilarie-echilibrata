import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { buildCsp, cspOrigin } from "@/lib/csp";
import { adminCookieOptions } from "@/lib/supabase/cookie-options";

/**
 * Rulează înaintea fiecărei pagini:
 * 1) pune Content-Security-Policy cu un nonce nou (Next.js îl aplică singur scripturilor lui);
 * 2) pentru /admin, reîmprospătează sesiunea Supabase a administratorului (cookie-urile de logare).
 * Protecția propriu-zisă a datelor e făcută de paginile admin (verifică utilizatorul)
 * și de regulile RLS din baza de date, nu de acest fișier.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const path = request.nextUrl.pathname;

  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp({
    nonce,
    path,
    isDev: process.env.NODE_ENV === "development",
    imageOrigin: cspOrigin(url),
    voice: Boolean(process.env.NEXT_PUBLIC_VOICE_AGENT_ID),
  });

  // Răspunsul „mergi mai departe”: nonce-ul și CSP-ul în antetele cererii (pentru randare)
  // și CSP-ul în antetele răspunsului (pentru browser). Se reface după fiecare schimbare de cookie.
  const forward = () => {
    const headers = new Headers(request.headers);
    headers.set("x-nonce", nonce);
    headers.set("Content-Security-Policy", csp);
    const next = NextResponse.next({ request: { headers } });
    next.headers.set("Content-Security-Policy", csp);
    return next;
  };

  let response = forward();

  const isAdmin = path === "/admin" || path.startsWith("/admin/");
  if (!isAdmin || !url || !key) return response;

  const secure = process.env.NODE_ENV === "production";
  const supabase = createServerClient(url, key, {
    cookieOptions: { httpOnly: true, secure, sameSite: "lax", path: "/" },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = forward();
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, adminCookieOptions(options, secure)),
        );
        Object.entries(headers ?? {}).forEach(([header, value]) => response.headers.set(header, value));
      },
    },
  });

  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: [
    {
      // Toate paginile; nu și API-ul, fișierele statice, iconițele și cererile de prefetch.
      source: "/((?!api|_next/static|_next/image|favicon.ico|icon.svg).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
