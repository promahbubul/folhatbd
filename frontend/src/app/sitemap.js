import { get, SITE_URL } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const [products, pages] = await Promise.all([get("/products"), get("/pages")]);
  return [
    ...["", "/products", "/offers", "/custom-order", "/faq", "/contact"].map((path) => ({ url: SITE_URL + path })),
    ...pages.map((p) => ({ url: `${SITE_URL}/${p.slug}`, lastModified: p.updatedAt })),
    ...products.map((p) => ({ url: `${SITE_URL}/products/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
