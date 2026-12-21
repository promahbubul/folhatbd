import Link from "next/link";
import { FaqList } from "@/components/shop/faq-list";
import { FruitImage } from "@/components/shop/fruit-image";
import { Hero } from "@/components/shop/hero";
import { ProductGrid } from "@/components/shop/product-card";
import { buttonVariants } from "@/components/ui/button";
import { shortDate, taka } from "@/lib/format";
import { get } from "@/lib/server-api";

const STEPS = [
  ["Choose your fruit", "ফল ও ওজন বাছাই করে কার্টে দিন।"],
  ["Give your address", "নাম, মোবাইল ও ঠিকানা দিন। অ্যাকাউন্ট খুলতে হবে না।"],
  ["Pay on delivery", "আমরা কল করে কনফার্ম করব। ফল হাতে পেয়ে টাকা দেবেন।"],
];

function Shelf({ title, href, products, offer }) {
  return (
    <section>
      <div className="mb-5 flex items-baseline justify-between border-b pb-2">
        <h2 className="text-xl font-bold">{title}</h2>
        <Link href={href} className="text-sm font-medium text-primary hover:underline">View all</Link>
      </div>
      <ProductGrid products={products} offer={offer} />
    </section>
  );
}

export default async function Home() {
  const [products, categories, banners, faqs, settings] = await Promise.all(["/products", "/categories", "/banners", "/faqs", "/settings"].map((path) => get(path)));
  const offers = products.filter((p) => p.variants.some((v) => v.comparePrice > v.price && v.stock > 0));
  const priced = products.filter((p) => p.variants[0].price > 0);
  const featured = priced.filter((p) => p.isFeatured);
  const rates = (featured.length ? featured : priced).slice(0, 7);
  // ছবি ছাড়া ফল হোমপেজে ফাঁকা দেখায়, সেগুলো তালিকার পেজে থাকে
  const inSeason = (await get("/products?inSeason=true")).filter((p) => p.images.length);
  const within = (list, c) => list.filter((p) => (p.category.parent ?? p.category).slug === c.slug);
  const groups = categories
    .filter((c) => !c.parentId)
    .map((c) => ({ ...c, all: within(products, c), products: within(priced, c) }))
    .filter((c) => c.all.length);
  // অল্প ফলের ক্যাটাগরি আলাদা সারিতে ফাঁকা দেখায়, তাই সেগুলো এক তালিকায় যায়
  const rows = groups.filter((c) => c.products.length >= 4);
  const others = groups.filter((c) => c.products.length < 4).flatMap((c) => c.products);

  return (
    <div className="space-y-14">
      <h1 className="sr-only">{settings.shopName}: fresh fruit from Badamtoli, Dhaka</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        {banners.length > 0 && <Hero banners={banners} />}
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
              <FruitImage src={(c.products.length ? c.products : c.all).findLast((p) => p.images[0])?.images[0].url} alt="" className="aspect-[3/2]" />
              <p className="mt-2 font-medium group-hover:underline">{c.name}</p>
              <p className="text-sm text-muted-foreground">{c.all.length} {c.all.length === 1 ? "item" : "items"}</p>
            </Link>
          ))}
        </div>
      </section>

      {inSeason.length >= 4 && <Shelf title="In season now" href="/products?inSeason=true" products={inSeason.slice(0, inSeason.length < 8 ? 4 : 8)} />}

      {offers.length >= 4 && <Shelf title="On offer today" href="/offers" products={offers.slice(0, 4)} offer />}

      <section className="rounded bg-muted p-6 sm:p-8">
        <h2 className="mb-5 text-xl font-bold">How to order</h2>
        <ol className="grid gap-6 sm:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <p className="font-semibold"><span className="mr-2 text-primary">{i + 1}.</span>{title}</p>
              <p className="mt-1 text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {rows.map((c) => (
        <Shelf key={c.id} title={c.name} href={`/products?category=${c.slug}`} products={c.products.slice(0, 4)} />
      ))}
      {(others.length >= 4 || !rows.length) && others.length > 0 && <Shelf title={rows.length ? "More fruits" : "All fruits"} href="/products" products={others.slice(0, 8)} />}

      {faqs.length > 0 && (
        <section className="grid gap-6 lg:grid-cols-[1fr_2fr]">
          <div>
            <h2 className="text-xl font-bold">Common questions</h2>
            <Link href="/faq" className="mt-2 inline-block text-sm font-medium text-primary hover:underline">See all questions</Link>
          </div>
          <FaqList faqs={faqs.slice(0, 5)} />
        </section>
      )}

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
