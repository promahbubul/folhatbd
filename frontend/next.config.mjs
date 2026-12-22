const backend = process.env.BACKEND_URL ?? "http://localhost:5000";

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  // ব্রাউজার শুধু এই সাইটের সাথে কথা বলে, তাই CORS বা কুকির ঝামেলা নেই
  // পুরোনো ঠিকানায় এলেও লগইন পেজে পৌঁছায়
  async redirects() {
    return [{ source: "/admin/login", destination: "/login", permanent: true }];
  },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${backend}/api/:path*` },
      { source: "/uploads/:path*", destination: `${backend}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
