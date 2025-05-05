
// next.config.mjs
import withPWA from '@ducanh2912/next-pwa';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: false,
    tsconfigPath: './tsconfig.json'
  },
  experimental: {
    serverActions: {
      allowedOrigins: []
    }
  }
};

// Configure PWA
const pwaConfig = withPWA({
  dest: "public", // Service worker destination directory
  disable: process.env.NODE_ENV === "development", // Disable PWA in development
  register: true, // Register the service worker
  skipWaiting: true, // Immediately activate new service workers
  // Add other PWA options as needed, e.g., caching strategies
  cacheOnFrontEndNav: true,
  reloadOnOnline: true,
});

// Apply PWA config to Next.js config
export default pwaConfig(nextConfig);
