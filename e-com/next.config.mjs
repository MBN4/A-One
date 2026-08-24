/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: "standalone",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  // bullmq is only ever used server-side (queue.ts, enqueued from API routes;
  // consumed by the separate worker process) — keeping it external avoids
  // webpack trying to statically bundle its optional/dynamic-require backends.
  experimental: {
    serverComponentsExternalPackages: ["bullmq"],
  },
};

export default nextConfig;
