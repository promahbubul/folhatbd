import Link from "next/link";
import { ProductGrid } from "@/components/shop/product-card";
import { get } from "@/lib/server-api";

export const metadata = { title: "Offers", description: "আজ যেসব ফলে ছাড় চলছে।", alternates: { canonical: "/offers" } };

export default async function Offers() {
  const products = await get("/products?offers=true");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Offers</h1>
        <p className="mt-1 text-muted-foreground">{metadata.description}</p>
      </div>
      {products.length ? <ProductGrid products={products} offer /> : <p>No offers today. <Link href="/products" className="font-medium text-primary underline">See all fruits</Link></p>}
    </div>
  );
}
