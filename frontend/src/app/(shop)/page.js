import { ArrowRight, HandCoins, RefreshCcw, Store, Truck } from "lucide-react";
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

// যা সত্যি, শুধু তাই: দাম আড়ত থেকে, ক্যাশ অন ডেলিভারি, ২৪ ঘণ্টার ফেরত নিয়ম
const promises = (settings) => [
  [Store, "Badamtoli rates", "আড়ত থেকে সরাসরি কেনা"],
  [Truck, `Dhaka delivery ${taka(settings.deliveryInsideDhaka)}`, settings.timeInsideDhaka || "ঢাকার বাইরেও পাঠাই"],
  [HandCoins, "Check, then pay", "ফল হাতে পেয়ে টাকা দিন"],
  [RefreshCcw, "Bad fruit replaced", "২৪ ঘণ্টার মধ্যে জানালে"],
];

function Heading({ title, note, href, link = "View all" }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        {note && <p className="mt-0.5 text-muted-foreground">{note}</p>}
      </div>
      {href && <Link href={href} className="group flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">{link}<ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></Link>}
    </div>
  );
}

function Shelf({ title, note, href, products, offer }) {
  return (
    <section>
      <Heading title={title} note={note} href={href} />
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
  // কেনা যায় এমনগুলো আগে
  // কেনা যায় এমন অন্তত ৪টি থাকলে শুধু সেগুলো, নইলে দাম জানতে চাওয়ার ফলও
  const seasonAll = (await get("/products?inSeason=true")).filter((p) => p.images.length);
  const seasonPriced = seasonAll.filter((p) => p.variants[0].price > 0);
  const inSeason = seasonPriced.length >= 4 ? seasonPriced : [...seasonPriced, ...seasonAll.filter((p) => !p.variants[0].price)];
  const seasonShown = inSeason.slice(0, seasonPriced.length >= 8 ? 8 : 4);
  const offerShown = offers.slice(0, 4);
  // একই ফল বারবার না দেখিয়ে নিচের সারিতে নতুন ফল
  const seen = new Set([...(inSeason.length >= 4 ? seasonShown : []), ...(offers.length >= 4 ? offerShown : [])].map((p) => p.id));
  const within = (list, c) => list.filter((p) => (p.category.parent ?? p.category).slug === c.slug);
  const groups = categories
    .filter((c) => !c.parentId)
    .map((c) => ({ ...c, all: within(products, c), products: within(priced, c), fresh: within(priced, c).filter((p) => !seen.has(p.id)) }))
    .filter((c) => c.all.length);
  // অল্প ফলের ক্যাটাগরি আলাদা সারিতে ফাঁকা দেখায়, তাই সেগুলো এক তালিকায় যায়
  const rows = groups.filter((c) => c.fresh.length >= 4);
  const others = groups.filter((c) => c.fresh.length < 4).flatMap((c) => c.fresh);

  return (
    <div className="space-y-16">
      <h1 className="sr-only">{settings.shopName}: fresh fruit from Badamtoli, Dhaka</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        {banners.length > 0 && <Hero banners={banners} />}
        {rates.length > 0 && (
          <section className="rounded-md border bg-card p-5">
            <div className="flex items-baseline justify-between border-b-2 border-foreground pb-2">
              <h2 className="text-lg font-bold">Today&apos;s rates</h2>
              <p className="text-sm text-muted-foreground">Badamtoli, {shortDate(new Date())}</p>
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
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border lg:col-span-2 lg:grid-cols-4">
          {promises(settings).map(([Icon, title, text]) => (
            <li key={title} className="flex flex-col gap-2 bg-card p-3.5 sm:flex-row sm:items-center sm:gap-3 sm:p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary"><Icon className="size-5" /></span>
              <span className="min-w-0 leading-snug"><span className="block font-semibold">{title}</span><span className="block text-sm text-muted-foreground">{text}</span></span>
            </li>
          ))}
        </ul>
      </div>

      <section>
        <Heading title="Shop by category" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
          {groups.map((c) => (
            <Link key={c.id} href={`/products?category=${c.slug}`} className="group relative block overflow-hidden rounded-md">
              <FruitImage src={(c.products.length ? c.products : c.all).findLast((p) => p.images[0])?.images[0].url} alt="" className="aspect-[4/3] rounded-md transition-transform duration-500 group-hover:scale-[1.04] sm:aspect-[3/2]" />
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-linear-to-t from-black/75 to-transparent p-3 pt-12 text-white sm:p-4 sm:pt-14">
                <span className="text-lg leading-tight font-bold sm:text-xl">{c.name}</span>
                <span className="shrink-0 text-sm text-white/85">{c.all.length}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {inSeason.length >= 4 && <Shelf title="In season now" note="এই সময়ের ফল, স্বাদও এখন সবচেয়ে ভালো" href="/products?inSeason=true" products={seasonShown} />}

      {offers.length >= 4 && <Shelf title="On offer today" note="আজকের আড়তের দরে বাড়তি ছাড়" href="/offers" products={offerShown} offer />}

      <section className="rounded-md bg-secondary px-6 py-8 sm:px-10">
        <h2 className="text-2xl font-bold tracking-tight">How to order</h2>
        <ol className="mt-6 grid gap-8 sm:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">{i + 1}</span>
              <span><span className="block font-semibold">{title}</span><span className="mt-1 block text-muted-foreground">{text}</span></span>
            </li>
          ))}
        </ol>
      </section>

      {rows.map((c) => (
        <Shelf key={c.id} title={c.name} href={`/products?category=${c.slug}`} products={c.fresh.slice(0, 4)} />
      ))}
      {(others.length >= 4 || !rows.length) && others.length > 0 && <Shelf title={rows.length ? "More fruits" : "All fruits"} href="/products" products={others.slice(0, 8)} />}

      {faqs.length > 0 && (
        <section className="grid gap-6 lg:grid-cols-[1fr_2fr]">
          <div className="self-start"><Heading title="Common questions" note="অর্ডারের আগে যা জানতে চান" href="/faq" link="See all" /></div>
          <FaqList faqs={faqs.slice(0, 5)} />
        </section>
      )}

      <section className="flex flex-col items-start justify-between gap-5 rounded-md bg-footer px-6 py-8 text-white sm:px-10 md:flex-row md:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Need something else, or a large quantity?</h2>
          <p className="mt-1 text-white/80">অফিস, অনুষ্ঠান বা দোকানের জন্য কোন ফল কতটুকু লাগবে লিখে পাঠান, আমরা দাম জানাব।</p>
        </div>
        <Link href="/custom-order" className={buttonVariants({ size: "lg", variant: "secondary", className: "h-11 shrink-0 px-6 text-base" })}>Place a custom order</Link>
      </section>
    </div>
  );
}
