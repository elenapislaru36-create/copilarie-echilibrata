import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    serverActions: {
      // Chestionarele de hârtie (/admin/crm/document): fișiere de cel mult 10 MB + câmpurile formularului.
      bodySizeLimit: "11mb",
    },
  },
};

export default nextConfig;
