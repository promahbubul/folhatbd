import Link from "next/link";
import { FruitImage } from "@/components/shop/fruit-image";
import { ProductGrid } from "@/components/shop/product-card";
import { buttonVariants } from "@/components/ui/button";
import { shortDate, taka } from "@/lib/format";
import { get } from "@/lib/server-api";

function Shelf({ title, href, products }) {
  return (
    <section>
      <div className="mb-5 flex items-baseline justify-between border-b pb-2">
        <h2 className="text-xl font-bold">{title}</h2>
        <Link href={href} className="text-sm font-medium text-primary hover:underline">View all</Link>
      </div>
      <ProductGrid products={products} />
    </section>
  );
}

export default async function Home() {
  const [products, categories] = await Promise.all([get("/products"), get("/categories")]);
  const featured = products.filter((p) => p.isFeatured);
  const rates = (featured.length ? featured : products).slice(0, 7);
  const groups = categories
    .map((c) => ({ ...c, products: products.filter((p) => p.category.slug === c.slug) }))
    .filter((c) => c.products.length);
  // অল্প ফলের ক্যাটাগরি আলাদা সারিতে ফাঁকা দেখায়, তাই সেগুলো এক তালিকায় যায়
  const rows = groups.filter((c) => c.products.length >= 4);
  const others = groups.filter((c) => c.products.length < 4).flatMap((c) => c.products);

  return (
    <div className="space-y-14">
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section className="relative flex min-h-80 items-end overflow-hidden rounded bg-footer lg:min-h-[26rem]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/banner.webp" alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
          <div className="relative w-full bg-linear-to-t from-black/85 via-black/60 to-transparent p-5 pt-28 text-white sm:p-8 sm:pt-32">
            <h1 className="text-3xl font-bold text-balance sm:text-4xl">বাদামতলীর তাজা ফল, কম দামে আপনার ঘরে</h1>
            <p className="mt-2 max-w-lg text-white/90">আড়ত থেকে সরাসরি কেনা। ফল হাতে পেয়ে টাকা দিন।</p>
            <Link href="/products" className={buttonVariants({ size: "lg", className: "mt-5 h-11 px-6 text-base" })}>Shop now</Link>
          </div>
        </section>
        {rates.length > 0 && (
          <section className="rounded border p-5">
            <div className="flex items-baseline justify-between border-b-2 border-foreground pb-2">
              <h2 className="text-lg font-bold">Today&apos;s rates</h2>
              <p className="text-sm text-muted-foreground">{shortDate(new Date())}</p>
            </div>
            <ul className="divide-y">
              {rates.map((p) => (
                <li key={p.id}>
                  <Link href={`/products/${p.slug}`} className="flex items-baseline gap-2 py-2.5 hover:text-primary">
                    <span className="font-medium">{p.name}</span>
                    <span className="text-sm text-muted-foreground">{p.variants[0].label}</span>
                    <span className="ml-auto font-semibold tabular-nums">{taka(p.variants[0].price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <section>
        <h2 className="mb-4 text-xl font-bold">Shop by category</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {groups.map((c) => (
            <Link key={c.id} href={`/products?category=${c.slug}`} className="group">
              <FruitImage src={c.products.find((p) => p.images[0])?.images[0].url} alt="" className="aspect-[3/2]" />
              <p className="mt-2 font-medium group-hover:underline">{c.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {rows.map((c) => (
        <Shelf key={c.id} title={c.name} href={`/products?category=${c.slug}`} products={c.products.slice(0, 4)} />
      ))}
      {others.length > 0 && <Shelf title={rows.length ? "More fruits" : "All fruits"} href="/products" products={others.slice(0, 8)} />}

      <section className="flex flex-col items-start justify-between gap-4 border-y py-8 md:flex-row md:items-center">
        <div>
          <h2 className="text-xl font-bold">Need something else, or a large quantity?</h2>
          <p className="mt-1 text-muted-foreground">কোন ফল কতটুকু লাগবে লিখে পাঠান, আমরা দাম জানাব।</p>
        </div>
        <Link href="/custom-order" className={buttonVariants({ size: "lg", variant: "outline", className: "h-11 px-5 text-base" })}>Place a custom order</Link>
      </section>
    </div>
  );
}
