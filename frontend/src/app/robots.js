import { SITE_URL } from "@/lib/server-api";

export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/login", "/api", "/checkout", "/order"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
