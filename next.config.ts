import type { NextConfig } from "next";
import { resolve } from "path";
import createMDX from "@next/mdx";
import createNextIntlPlugin from "next-intl/plugin";

/**
 * Content-Security-Policy — production only. Dev is skipped because Turbopack /
 * React Fast Refresh need 'unsafe-eval' and websocket connections that a strict
 * policy would block.
 *
 * Allowed beyond 'self':
 *  - script/connect: plausible.io (privacy analytics, loaded only when
 *    NEXT_PUBLIC_PLAUSIBLE_DOMAIN is set)
 *  - img: the GitHub stats card used on the About page
 *  - 'unsafe-inline' for scripts (JSON-LD + Next bootstrap, no nonce infra) and
 *    styles (Tailwind + inline style attributes)
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "img-src 'self' data: blob: https://github-profile-summary-cards.vercel.app",
  "font-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline' https://plausible.io",
  "connect-src 'self' https://plausible.io",
  "upgrade-insecure-requests",
].join("; ");

// Baseline security headers — safe on every route (incl. the static design
// mockups in /public, which are never framed and load no policy-sensitive
// resources via these headers).
const baseSecurityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const cspHeader = { key: "Content-Security-Policy", value: contentSecurityPolicy };

// Static prototypes shown inside /demos: framing allowed by this site only.
// Every other route keeps X-Frame-Options DENY.
const DEMO_DIRS = ["centstep", "wise-wealthy", "vibe", "boa-traiteur", "gti350", "kim-dubois", "ton-personal-shopper", "crcc"];
const frameableHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
];

const nextConfig: NextConfig = {
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  // Wise & Wealthy was renamed Centstep (Nov. 2026): old case-study links keep working.
  // Clean URL for the Centstep waitlist preview: /centstep serves the static page.
  async rewrites() {
    return [{ source: "/centstep", destination: "/centstep/index.html" }];
  },
  async redirects() {
    return [
      { source: "/:locale(fr|en)/projects/wise-wealthy", destination: "/:locale/projects/centstep", permanent: true },
      { source: "/projects/wise-wealthy", destination: "/projects/centstep", permanent: true },
    ];
  },
  turbopack: {
    root: resolve(__dirname),
  },
  async headers() {
    const rules = [{ source: "/:path*", headers: baseSecurityHeaders }];
    // Later rules win for the same key: SAMEORIGIN replaces DENY on the demo prototypes.
    rules.push(...DEMO_DIRS.map((d) => ({ source: `/${d}/:path*`, headers: frameableHeaders })));
    // The strict CSP is applied ONLY to the locale-prefixed Next app pages
    // (/fr, /en, /fr/*, /en/*). The static Claude-Design mockups live at
    // top-level dirs (/vibe, /wise-wealthy, /kim-dubois, …) and load Google
    // Fonts, unpkg, the Tailwind CDN and Babel (which needs 'unsafe-eval') —
    // a strict CSP would break them, so they are deliberately left uncovered.
    if (process.env.NODE_ENV === "production") {
      rules.push(
        { source: "/:locale(fr|en)", headers: [cspHeader] },
        { source: "/:locale(fr|en)/:path*", headers: [cspHeader] },
      );
    }
    return rules;
  },
};

const withMDX = createMDX({});
const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

export default withNextIntl(withMDX(nextConfig));
