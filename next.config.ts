import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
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
        // Panoul admin nu poate fi pus într-un iframe pe alt site (clickjacking).
        // NU pentru /tg: Telegram Web deschide Mini App-ul într-un iframe.
        source: "/admin/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
    ];
  },
};

export default nextConfig;
