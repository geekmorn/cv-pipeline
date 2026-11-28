import type { NextConfig } from "next"

// Validates env implicitly during build
import "./env/env"

const nextConfig: NextConfig = {
  reactStrictMode: true,
  reactCompiler: true,
  typedRoutes: true,
  // Native / heavy server-only packages stay out of the bundle
  serverExternalPackages: ["@libsql/client", "libsql", "playwright-core"],
  experimental: {
    serverActions: {
      // Uploaded CVs (PDF/DOCX) go through a server action
      bodySizeLimit: "10mb",
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ]
  },
}

export default nextConfig
