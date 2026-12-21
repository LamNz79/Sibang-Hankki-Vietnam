import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), geolocation=(), microphone=()" },
];

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: "security",
  },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async rewrites() {
    const backend = process.env.API_BASE_URL ?? "http://localhost:8080";
    // Every top-level /api path in src/lib/api/endpoints.ts except "reservations", which has its own route handler.
    return ["auth", "account", "customer", "owner", "admin", "venue", "locations", "restaurants", "home-content"].map((scope) => ({
      source: `/api/${scope}/:path*`,
      destination: `${backend}/api/${scope}/:path*`,
    }));
  },
};

export default withNextIntl(nextConfig);
