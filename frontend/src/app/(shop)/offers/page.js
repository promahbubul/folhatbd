import Link from "next/link";
import { PageTitle } from "@/components/shop/page-title";
import { ProductGrid } from "@/components/shop/product-card";
import { get } from "@/lib/server-api";

export const metadata = { title: "Offers", description: "আজ যেসব ফলে ছাড় চলছে।", alternates: { canonical: "/offers" } };

export default async function Offers() {
  const products = await get("/products?offers=true");
  return (
    <div className="space-y-6">
      <PageTitle title="Offers" note={metadata.description} />
      {products.length ? <ProductGrid products={products} offer /> : <p>No offers today. <Link href="/products" className="font-medium text-primary underline">See all fruits</Link></p>}
    </div>
  );
}
