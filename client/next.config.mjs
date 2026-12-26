/** @type {import('next').NextConfig} */
if (process.env.VERCEL_ENV === 'production') {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl || !/^https:\/\/[^/]+\/api\/?$/.test(apiUrl) || /localhost|127\.0\.0\.1/.test(apiUrl)) {
    throw new Error('Set NEXT_PUBLIC_API_URL to the public HTTPS API URL ending in /api.');
  }
}

const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com', pathname: '/**' }],
    formats: ['image/avif', 'image/webp'],
  },
  experimental: { optimizePackageImports: ['lucide-react'] },
};
export default nextConfig;
