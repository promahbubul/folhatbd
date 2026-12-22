import { notFound } from "next/navigation";
import { Breadcrumb, categoryTrail } from "@/components/shop/breadcrumb";
import { TrackView } from "@/components/shop/meta-pixel";
import { ProductGrid } from "@/components/shop/product-card";
import { AskPanel, Contents, Gallery, PurchasePanel } from "@/components/shop/product-detail";
import { RatingLine, ReviewList } from "@/components/shop/reviews";
import { get, SITE_URL } from "@/lib/server-api";

const load = async (params) => get(`/products/${encodeURIComponent(decodeURIComponent((await params).slug))}`);

export async function generateMetadata({ params }) {
  const p = await load(params);
  if (!p) return { title: "Not found" };
  const v = p.variants[0];
  const title = v.price ? `${p.name}, ${v.label} ৳${v.price}` : p.name;
  const description = p.description ?? undefined;
  return {
    title,
    description,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title, description, siteName: "Folhat BD", locale: "en_US", url: `/products/${p.slug}`, images: p.images.map((i) => i.url) },
  };
}

export default async function ProductPage({ params }) {
  const product = await load(params);
  if (!product) notFound();
  const settings = await get("/settings");
  const facts = [["Origin", product.origin], ["Taste", product.taste], ["Season", product.season]].filter(([, v]) => v);
  const { category } = product;
  // একই ক্যাটাগরির ফল আগে, কম পড়লে বড় ক্যাটাগরি থেকে
  const near = (p) => p.category.slug === category.slug;
  const related = (await get(`/products?category=${(category.parent ?? category).slug}`)).filter((p) => p.id !== product.id).sort((a, b) => near(b) - near(a)).slice(0, 4);
  const priced = product.variants[0].price > 0;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description ?? undefined,
    image: product.images.map((i) => new URL(i.url, SITE_URL).href),
    // আসল রিভিউ থাকলেই শুধু রেটিং যায়
    ...(product.reviews.count > 0 && { aggregateRating: { "@type": "AggregateRating", ratingValue: product.reviews.average, reviewCount: product.reviews.count } }),
    offers: product.variants.map((v) => ({
      "@type": "Offer",
      name: v.label,
      price: v.price,
      priceCurrency: "BDT",
      availability: `https://schema.org/${v.stock > 0 ? "InStock" : "OutOfStock"}`,
    })),
  };

  return (
    <div className="space-y-14">
 {priced && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <TrackView event="ViewContent" data={{ content_ids: product.variants.map((v) => String(v.id)), content_name: product.name, content_type: "product", ...(priced && { value: product.variants[0].price, currency: "BDT" }) }} />
      <div className="space-y-5">
      <Breadcrumb items={[...categoryTrail(category), [product.name]]} />
      <div className="grid gap-6 md:grid-cols-2 md:gap-12 lg:grid-cols-[1fr_1.1fr]">
        <Gallery product={product} />
        <div className="space-y-6">
          <div>
            {category && <p className="mb-1 text-sm font-semibold tracking-wide text-primary uppercase">{category.name}</p>}
            <h1 className="text-3xl font-bold sm:text-4xl">{product.name}</h1>
            <RatingLine reviews={product.reviews} href="#reviews" />
          </div>
          {priced ? <PurchasePanel product={product} settings={settings} /> : <AskPanel product={product} settings={settings} />}
          <Contents product={product} />
          {facts.length > 0 && (
            <dl className="grid overflow-hidden rounded-xl border bg-card sm:auto-cols-fr sm:grid-flow-col sm:divide-x">
              {facts.map(([label, value]) => <div key={label} className="flex gap-4 border-b px-4 py-3 last:border-b-0 sm:block sm:border-b-0"><dt className="w-24 shrink-0 text-sm text-muted-foreground sm:w-auto">{label}</dt><dd className="font-medium">{value}</dd></div>)}
            </dl>
          )}
          {product.description && <p className="max-w-prose whitespace-pre-line">{product.description}</p>}
          {product.storageTips && (
            <div className="max-w-prose space-y-1 rounded-xl bg-muted/70 p-4">
              <h2 className="font-semibold">Storage tips</h2>
              <p className="whitespace-pre-line text-muted-foreground">{product.storageTips}</p>
            </div>
          )}
        </div>
      </div>
      </div>
      <ReviewList reviews={product.reviews} />
      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">You may also like</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
