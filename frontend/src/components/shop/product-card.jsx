import Link from "next/link";
import { AddButton } from "@/components/shop/add-button";
import { FruitImage } from "@/components/shop/fruit-image";
import { Price } from "@/components/shop/price";

const isOffer = (v) => v.stock > 0 && v.comparePrice > v.price;

// offer দিলে ছাড় চলা ওজনটাই কার্ডে দেখায়
export function ProductCard({ product, offer }) {
  const variant = (offer && product.variants.find(isOffer)) || (product.variants.find((v) => v.stock > 0) ?? product.variants[0]);
  const off = variant.comparePrice > variant.price ? variant.comparePrice - variant.price : 0;
  return (
    <article className="group relative flex flex-col">
      <div className="relative overflow-hidden rounded-md">
        <FruitImage src={product.images[0]?.url} alt={product.name} className="rounded-md transition-transform duration-500 group-hover:scale-[1.04]" />
        {off > 0 && <span className="absolute top-2 left-2 rounded-sm bg-brand px-1.5 py-0.5 text-xs font-semibold text-brand-foreground">Save ৳{off}</span>}
      </div>
      <h3 className="mt-3 text-[1.05rem] leading-snug font-semibold">
        <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0 group-hover:text-primary">{product.name}</Link>
      </h3>
      <p className="text-sm text-muted-foreground">{variant.label}</p>
      <Price variant={variant} className="mt-1.5 mb-3 text-lg" />
      <div className="mt-auto"><AddButton product={product} variant={variant} /></div>
    </article>
  );
}

export function ProductGrid({ products, offer }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
      {products.map((p) => <ProductCard key={p.id} product={p} offer={offer} />)}
    </div>
  );
}
