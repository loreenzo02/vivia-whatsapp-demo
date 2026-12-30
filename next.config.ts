import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Evita que `next dev` genere un AGENTS.md en la raíz.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
