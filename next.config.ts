import type { NextConfig } from "next";

/**
 * GitHub Pages (găzduire temporară, până la Vercel):
 * `npm run build:pages` setează GITHUB_PAGES=1 → export static în out/
 * servit din sub-calea /copilarie-echilibrata.
 * Build-ul obișnuit (`npm run build`, Vercel) rămâne neschimbat.
 */
const isGithubPages = process.env.GITHUB_PAGES === "1";
const pagesBasePath = "/copilarie-echilibrata";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  ...(isGithubPages && {
    output: "export",
    basePath: pagesBasePath,
    trailingSlash: true,
    images: { unoptimized: true },
  }),
};

export default nextConfig;
