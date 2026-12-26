const apiOrigin =
  process.env.API_PROXY_ORIGIN ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000";

/** @type {import('next').NextConfig} */
const nextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Proxy /api/* to the Express backend so BetterAuth cookies are first-party
  // and are not blocked by browsers as third-party cookies.
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
