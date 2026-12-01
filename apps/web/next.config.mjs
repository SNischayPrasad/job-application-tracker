/** @type {import('next').NextConfig} */
const API_URL = process.env.API_URL ?? 'http://localhost:3001';

const nextConfig = {
  output: 'standalone',
  async rewrites() {
    // Same-origin proxy: the browser talks to /api/*, so the httpOnly JWT cookie just works.
    return [{ source: '/api/:path*', destination: `${API_URL}/:path*` }];
  },
};

export default nextConfig;
