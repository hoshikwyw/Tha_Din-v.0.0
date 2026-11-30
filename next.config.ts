import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import { ALLOWED_IMAGE_HOSTS } from "./lib/images";

/**
 * Baseline response headers. None were set before.
 *
 * SAMEORIGIN rather than DENY: the Sanity Studio at /studio frames pages from
 * this same origin for previews.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [
      // The section pages are views of the home feed.
      { source: "/vlogs", destination: "/?kind=vlog", permanent: true },
      { source: "/projects", destination: "/?kind=project", permanent: true },
      // Admin screens moved with the rest of the old /news addresses.
      { source: "/news", destination: "/", permanent: true },
      // One author now: every old profile address is the About page.
      { source: "/user/:id", destination: "/about", permanent: true },
      { source: "/news/create", destination: "/posts/new", permanent: true },
      { source: "/news/:id/edit", destination: "/posts/:id/edit", permanent: true },
    ];
  },
  // Type errors now fail the build. They were being ignored, which is how the
  // broken `next-auth.d.ts` module augmentation went unnoticed.
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    // Previously `hostname: "*"`, which turned the optimiser into an open image
    // proxy: anyone could pass /_next/image?url=<any-url> and have this server
    // fetch it, burning bandwidth and laundering requests through our IP.
    remotePatterns: ALLOWED_IMAGE_HOSTS.map((hostname) => ({
      protocol: "https" as const,
      hostname,
    })),
    // `dangerouslyAllowSVG` was on. SVGs are executable documents; serving one
    // from our own origin is a stored-XSS vector. The placeholder fallback is an
    // inline data: URI rendered with `unoptimized`, so it does not need this.
    dangerouslyAllowSVG: false,
    contentDispositionType: "attachment",
  },
};

export default withSentryConfig(nextConfig, {
  org: "orovibe",
  project: "javascript-nextjs",
  silent: !process.env.CI,
  widenClientFileUpload: true,
  reactComponentAnnotation: { enabled: true },
  sourcemaps: {
    disable: !process.env.SENTRY_AUTH_TOKEN,
  },
});
