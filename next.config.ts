import type { NextConfig } from 'next';

const config: NextConfig = {
  // Pin the workspace root. Without this, Turbopack walks up looking for a
  // lockfile and can land on the home directory if one was ever created there.
  turbopack: { root: import.meta.dirname },

  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: true,

  images: {
    // Section 9. Storage images are served through short-TTL signed URLs, so
    // the hostname is the Supabase project domain.
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/**' }],
  },

  headers: () => {
    // Section 6. CSP is deliberately not set here yet: it needs the nonce
    // plumbing that lands with middleware in Milestone 3. Tracked in ADR 0006.
    return Promise.resolve([
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
        ],
      },
    ]);
  },
};

export default config;
