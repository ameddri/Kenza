import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  devIndicators: false,
  // Fixed at build time, so the private gate can't be lost if a runtime variable is missing.
  env: { HOST_GATE: process.env.NETLIFY === "true" ? "on" : "off" },
};

export default nextConfig;
