import type { NextConfig } from "next";

/**
 * Keep Server Action bodies large enough for ordinary forms.
 * Image uploads do not go through Server Actions — they use signed Storage
 * URLs (`/api/school/media` → direct PUT to Supabase) so they work the same
 * on localhost and on Vercel production.
 */
const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
    optimizePackageImports: ["@supabase/supabase-js", "@supabase/ssr"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
