import type { NextConfig } from 'next';

const normalizeBackendApiTarget = (raw?: string): string => {
  const cleaned = (raw || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
};

const apiTarget = normalizeBackendApiTarget(process.env.NEXT_PUBLIC_API_URL);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: '/backend-api/:path*',
        destination: `${apiTarget}/:path*`,
      },
    ];
  },
};

export default nextConfig;
