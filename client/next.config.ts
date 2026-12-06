import type { NextConfig } from "next"

// The browser only ever talks to this app's own address: /api/* is passed through to the
// backend (API_URL, where the Express server is deployed). That keeps the login cookie
// first-party, so it works even though the app and the server live on different sites.
// API_URL is read when the app is built or started (not sent to the browser).
const API_URL = process.env.API_URL ?? "http://localhost:4000"

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/:path*` }]
  },
}

export default nextConfig
