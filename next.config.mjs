/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  typescript: {
    // !! WARN !!
    // Dangerously allow production builds to successfully complete even if
    // your project has type errors.
    // !! WARN !!
    ignoreBuildErrors: false, // Keep this false for type safety
    tsconfigPath: './tsconfig.json'
  },
  experimental: {
    // typedRoutes: true, // Keep if needed, enables type checking for Link hrefs etc.
    serverActions: true, // Enable server actions
  }
};

export default nextConfig;
