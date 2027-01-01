import { withSentryConfig } from "@sentry/nextjs";
import type { NextConfig } from "next";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

// patch-package edits packages in node_modules without changing their version,
// and webpack's cache only notices a node_modules change when the version does.
// A restored .next/cache would keep the unpatched code (#157), so tie the cache
// to the contents of patches/.
const patchesDir = path.join(process.cwd(), "patches");
const patchesHash = createHash("sha256");
if (existsSync(patchesDir)) {
  for (const file of readdirSync(patchesDir).sort()) {
    patchesHash.update(file).update(readFileSync(path.join(patchesDir, file)));
  }
}
const patchesVersion = patchesHash.digest("hex").slice(0, 16);

const nextConfig: NextConfig = {
  webpack(config) {
    if (config.cache?.type === "filesystem") {
      config.cache.version = `${config.cache.version}|patches:${patchesVersion}`;
    }
    return config;
  },
  // Expose the build commit SHA to the client bundle so the bottom-right
  // version badge can render it. Lets support quickly identify whether a
  // user is on a stale cached bundle vs. the current deploy.
  env: {
    NEXT_PUBLIC_BUILD_SHA:
      process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || 'dev',
  },
  // Performance optimizations
  experimental: {
    optimizePackageImports: ['@/components/ui', '@/lib'],
  },
  // Image optimization
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  // Compression
  compress: true,
  // SEO optimizations
  trailingSlash: false,
  // Security headers for SEO (restored from security audit)
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(self), geolocation=(), payment=()',
          },
          {
            key: 'Content-Security-Policy',
            // Stripe: js.stripe.com (Stripe.js), api.stripe.com + m.stripe.com (XHR/beacons),
            // hooks.stripe.com + js.stripe.com frames (Elements iframes + 3DS challenges).
            // PostHog: *.i.posthog.com for analytics (connect-src) and remote config/recorder scripts
            // from us-assets.i.posthog.com (script-src). Sentry Replay compresses in a blob: worker.
            // TracerKit: loader script from tracerkit.com, which serves the Headstream tracker (in.headstream.app).
            // UserProof: SDK script and event beacons on ingest.getuserproof.com (public pages only).
            // react-pdf compiles its layout engine (yoga) from WebAssembly that it fetches from a data: URL,
            // so PDF export needs 'wasm-unsafe-eval' (Wasm only, not string eval) and data: in connect-src.
            // Dev only: Next's dev runtime evaluates strings, so without 'unsafe-eval' the page never hydrates.
            value: `default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''} https://tracerkit.com https://in.headstream.app https://cdn.usefathom.com https://js.stripe.com https://*.i.posthog.com https://ingest.getuserproof.com; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' data: https://api.openai.com https://tracerkit.com https://in.headstream.app https://cdn.usefathom.com https://honeywarden.com https://api.stripe.com https://m.stripe.com https://r.stripe.com https://*.i.posthog.com https://app.posthog.com https://ingest.getuserproof.com; media-src 'self'; object-src 'none'; frame-src 'self' https://js.stripe.com https://hooks.stripe.com;`,
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
      {
        // Share links carry the access token in the path. Send only the origin
        // as referrer, so the next page's analytics never see the token.
        // Overrides the site-wide Referrer-Policy above.
        source: '/i/:path*',
        headers: [
          {
            key: 'Referrer-Policy',
            value: 'strict-origin',
          },
        ],
      },
    ]
  },
  // Redirects for SEO
  async redirects() {
    return [
      {
        source: '/invoicecommand',
        destination: '/',
        permanent: true,
      },
    ]
  },
};

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://github.com/getsentry/sentry-webpack-plugin#options

  org: "coreys-apps",
  project: "invoicecommand",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Webpack-specific options
  webpack: {
    // Automatically annotate React components to show their full name in breadcrumbs and session replay
    reactComponentAnnotation: {
      enabled: true,
    },
    // Automatically tree-shake Sentry logger statements to reduce bundle size
    treeshake: {
      removeDebugLogging: true,
    },
  },
});
