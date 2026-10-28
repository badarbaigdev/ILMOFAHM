import type { NextConfig } from "next";

/**
 * School logos/photos upload via Server Actions (multipart FormData).
 * Default body limit is 1 MB; media allows up to 5 MB, so raise both the
 * action parser and the 15.5+ proxy/middleware buffers together.
 *
 * proxyClientMaxBodySize / middlewareClientMaxBodySize are supported in
 * Next 15.5+ but not yet on the published ExperimentalConfig type.
 */
const MEDIA_BODY_LIMIT = "6mb";

const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: MEDIA_BODY_LIMIT,
    },
    proxyClientMaxBodySize: MEDIA_BODY_LIMIT,
    middlewareClientMaxBodySize: MEDIA_BODY_LIMIT,
  },
} satisfies NextConfig & {
  experimental?: {
    proxyClientMaxBodySize?: string;
    middlewareClientMaxBodySize?: string;
  };
};

export default nextConfig;
