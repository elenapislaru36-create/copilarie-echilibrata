import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Facturile PDF: pdfkit își citește singur fișierele, deci rămâne în afara pachetului; fonturile se adaugă la publicare.
  serverExternalPackages: ["pdfkit"],
  outputFileTracingIncludes: {
    "/api/facturi/**": ["./assets/fonts/*.ttf"],
    "/admin/crm/**": ["./assets/fonts/*.ttf"],
  },
  experimental: {
    serverActions: {
      // Chestionarele de hârtie (/admin/crm/document): fișiere de cel mult 4 MB + câmpurile formularului (Vercel acceptă cel mult 4,5 MB).
      bodySizeLimit: "5mb",
    },
  },
  async headers() {
    return [
      {
        // Protecții de bază ale browserului, pe toate paginile. Codul nu folosește camera, microfonul sau locația.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // Panoul admin nu poate fi pus într-un iframe pe alt site (clickjacking), nici în browserele vechi.
        // Content-Security-Policy (inclusiv frame-ancestors) vine din proxy.ts, cu nonce, pe toate paginile.
        source: "/admin/:path*",
        headers: [{ key: "X-Frame-Options", value: "DENY" }],
      },
    ];
  },
};

export default nextConfig;
