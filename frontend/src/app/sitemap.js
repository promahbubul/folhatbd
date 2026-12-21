import { get, SITE_URL } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const products = await get("/products");
  return [
    ...["", "/products", "/custom-order"].map((path) => ({ url: SITE_URL + path })),
    ...products.map((p) => ({ url: `${SITE_URL}/products/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
