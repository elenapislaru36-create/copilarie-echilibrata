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
};

export default nextConfig;
