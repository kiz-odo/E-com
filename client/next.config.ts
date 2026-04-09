import type { NextConfig } from "next";

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');

const resolveApiProxyTarget = () => {
  const configuredPublicApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  const explicitProxyTarget = process.env.API_PROXY_TARGET?.trim();
  const fallbackProxyTarget = 'http://localhost:5000/api';

  const candidate = explicitProxyTarget || configuredPublicApiUrl || fallbackProxyTarget;
  if (!/^https?:\/\//i.test(candidate)) {
    return fallbackProxyTarget;
  }

  return trimTrailingSlash(candidate);
};

const nextConfig: NextConfig = {
  // Enable React strict mode for better development practices
  reactStrictMode: true,

  // Required for Docker multi-stage builds (copies .next/standalone)
  output: 'standalone',

  // Compress responses with gzip
  compress: true,

  // Rewrite API calls to the backend server
  async rewrites() {
    const apiProxyTarget = resolveApiProxyTarget();
    return [
      {
        source: '/api/:path*',
        destination: `${apiProxyTarget}/:path*`,
      },
    ];
  },

  // Custom cache headers for static assets
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
      {
        source: '/:path*.(jpg|jpeg|png|gif|ico|svg|webp)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=43200' },
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
    ];
  },

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
    ],
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24, // 24 hours
  },

  // Experimental performance features
  experimental: {
    optimizeCss: true,
  },

  // Turbopack config (silences webpack-only config warning in Next.js 16+)
  turbopack: {
    // Force workspace root to the client app to avoid multi-lockfile inference warnings.
    root: process.cwd(),
  },

  // Webpack analysis (run ANALYZE=true npm run build)
  webpack: (config, { isServer }) => {
    if (process.env.ANALYZE === 'true') {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { BundleAnalyzerPlugin } = require('webpack-bundle-analyzer');
      config.plugins.push(
        new BundleAnalyzerPlugin({
          analyzerMode: 'static',
          reportFilename: isServer ? '../analyze/server.html' : './analyze/client.html',
          openAnalyzer: false,
        })
      );
    }
    return config;
  },
};

export default nextConfig;
