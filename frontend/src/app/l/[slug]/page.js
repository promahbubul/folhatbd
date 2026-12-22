import { HandCoins, RefreshCcw, Truck } from "lucide-react";
import { notFound } from "next/navigation";
import { FaqList } from "@/components/shop/faq-list";
import { FruitImage } from "@/components/shop/fruit-image";
import { LandingOrder } from "@/components/shop/landing-order";
import { RichText } from "@/components/shop/markdown";
import { TrackView } from "@/components/shop/meta-pixel";
import { Price } from "@/components/shop/price";
import { Contents } from "@/components/shop/product-detail";
import { RatingLine, ReviewList } from "@/components/shop/reviews";
import { buttonVariants } from "@/components/ui/button";
import { taka } from "@/lib/format";
import { get } from "@/lib/server-api";

const load = async (params) => {
  const { slug } = await params;
  return /^[a-z0-9-]+$/.test(slug) ? get(`/landings/${slug}`) : null;
};

export async function generateMetadata({ params }) {
  const page = await load(params);
  if (!page) return { title: "Page not found" };
  const description = page.subtitle ?? page.product.description ?? undefined;
  const image = page.image ?? page.product.images[0]?.url;
  return {
    title: page.title,
    description,
    robots: { index: false }, // একই ফলের আসল পেজ সার্চে আছে
    openGraph: { title: page.title, description, siteName: "Folhat BD", locale: "en_US", url: `/l/${page.slug}`, images: image ? [image] : [] },
  };
}

export default async function LandingPage({ params }) {
  const page = await load(params);
  if (!page) notFound();
  const [settings, areas, faqs, methods] = await Promise.all([get("/settings"), get("/areas"), get("/faqs"), get("/payment-methods")]);
  const { product } = page;
  const variant = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const facts = [["Origin", product.origin], ["Taste", product.taste], ["Season", product.season]].filter(([, v]) => v);

  return (
    <div className="space-y-12">
      <TrackView event="ViewContent" data={{ content_ids: product.variants.map((v) => String(v.id)), content_name: product.name, content_type: "product", value: variant.price, currency: "BDT" }} />
      <section className="grid items-center gap-6 md:grid-cols-2 md:gap-12">
        <FruitImage priority src={page.image ?? product.images[0]?.url} alt={product.name} className="w-full rounded-xl shadow-card" />
        <div className="space-y-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">{page.title}</h1>
            <RatingLine reviews={product.reviews} href="#reviews" />
          </div>
          {page.subtitle && <p className="text-lg whitespace-pre-line text-muted-foreground">{page.subtitle}</p>}
          <p className="flex flex-wrap items-baseline gap-x-3"><Price variant={variant} className="text-3xl" save /> <span className="text-muted-foreground">{variant.label}</span></p>
          <a href="#order" className={buttonVariants({ size: "lg", className: "h-12 w-full px-8 text-base sm:w-auto" })}>Order now</a>
          <ul className="space-y-2 border-t pt-4">
            <li className="flex gap-2.5"><Truck className="mt-0.5 size-5 shrink-0 text-primary" />Dhaka {taka(settings.deliveryInsideDhaka)}{settings.timeInsideDhaka && `, ${settings.timeInsideDhaka}`}. Outside Dhaka {taka(settings.deliveryOutsideDhaka)}.{settings.freeInsideDhaka && ` Free in Dhaka from ${taka(settings.freeInsideDhaka)}.`}</li>
            <li className="flex gap-2.5"><HandCoins className="mt-0.5 size-5 shrink-0 text-primary" />Cash on delivery. Check the fruit, then pay.</li>
            <li className="flex gap-2.5"><RefreshCcw className="mt-0.5 size-5 shrink-0 text-primary" />Bad fruit replaced if you tell us within 24 hours.</li>
          </ul>
        </div>
      </section>

      <section className="grid gap-8 md:grid-cols-[1.4fr_1fr] md:gap-12">
        <div>{page.body || product.description ? <RichText>{page.body ?? product.description}</RichText> : null}</div>
        <div className="space-y-5">
          <Contents product={product} />
          {facts.length > 0 && (
            <dl className="divide-y border-y">
              {facts.map(([label, value]) => <div key={label} className="flex gap-4 py-2.5"><dt className="w-20 shrink-0 text-muted-foreground">{label}</dt><dd>{value}</dd></div>)}
            </dl>
          )}
        </div>
      </section>

      {product.reviews.count > 0 && <ReviewList reviews={product.reviews} />}
      <LandingOrder product={product} settings={settings} areas={areas} methods={methods} slug={page.slug} />
      {faqs.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight">Common questions</h2>
          <FaqList faqs={faqs.slice(0, 5)} />
        </section>
      )}
    </div>
  );
}
