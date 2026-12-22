import { Leaf } from "lucide-react";
import Link from "next/link";
import { Breadcrumb } from "@/components/shop/breadcrumb";
import { ProductGrid } from "@/components/shop/product-card";
import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { get } from "@/lib/server-api";
import { cn } from "@/lib/utils";

const SORTS = [["new", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"]];

const first = (v) => (Array.isArray(v) ? v[0] : v) || undefined;
const query = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
  return s ? `?${s}` : "";
};

async function load(searchParams) {
  const sp = await searchParams;
  const params = { category: first(sp.category), q: first(sp.q)?.slice(0, 100), sort: first(sp.sort), inSeason: first(sp.inSeason) === "true" ? "true" : undefined };
  const categories = await get("/categories");
  const category = categories.find((c) => c.slug === params.category);
  const parent = categories.find((c) => c.id === category?.parentId);
  // বড় ক্যাটাগরিতে ভেতরেরগুলো, ভেতরেরটাতে পাশেরগুলো, নইলে সব বড় ক্যাটাগরি
  const inside = categories.filter((c) => c.parentId === (parent ?? category)?.id);
  const top = parent ?? category;
  const chips = inside.length ? inside : categories.filter((c) => !c.parentId);
  const heading = params.q ? `Results for "${params.q}"` : (category?.name ?? (params.inSeason ? "In season now" : "All fruits"));
  return { params, category, parent, chips, allSlug: inside.length ? top?.slug : undefined, heading };
}

export async function generateMetadata({ searchParams }) {
  const { heading } = await load(searchParams);
  return { title: heading };
}

export default async function Products({ searchParams }) {
  const { params, category, parent, chips, allSlug, heading } = await load(searchParams);
  const products = await get(`/products${query(params)}`);
  const link = (change) => `/products${query({ ...params, ...change })}`;

  const chip = (slug, label) => {
    const active = params.category === slug;
    return <Link key={label} href={link({ category: slug, q: undefined })} aria-current={active ? "page" : undefined} className={cn("shrink-0 rounded-full border bg-card px-4 py-1.5 font-medium whitespace-nowrap shadow-xs transition-colors hover:border-primary/50 hover:text-primary", active && "border-primary bg-primary text-primary-foreground hover:text-primary-foreground")}>{label}</Link>;
  };

  return (
    <div className="space-y-5">
      <Breadcrumb items={[["All fruits", category || params.q || params.inSeason ? "/products" : undefined], ...(parent ? [[parent.name, `/products?category=${parent.slug}`]] : []), ...(category || params.q || params.inSeason ? [[heading]] : [])]} />
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h1 className="text-3xl font-bold sm:text-4xl">{heading}</h1>
        <p className="rounded-full bg-secondary px-2.5 py-0.5 text-sm font-semibold text-primary">{products.length} {products.length === 1 ? "fruit" : "fruits"}</p>
      </div>
      <nav aria-label="Categories" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {chip(allSlug, "All")}
        {chips.map((c) => chip(c.slug, c.name))}
      </nav>
      <nav aria-label="Sort" className="flex flex-wrap items-center justify-between gap-3 border-y py-3 text-sm">
        <Link href={link({ inSeason: params.inSeason ? undefined : "true" })} aria-current={params.inSeason ? "true" : undefined} className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium transition-colors", params.inSeason ? "border-leaf bg-leaf text-white" : "bg-card text-muted-foreground hover:border-leaf hover:text-leaf")}><Leaf className="size-4" /> In season now</Link>
        <span className="flex items-center gap-1">
          <span className="mr-1 hidden text-muted-foreground sm:inline">Sort by</span>
          <span className="flex rounded-lg bg-muted p-1">
            {SORTS.map(([value, label]) => {
              const active = (params.sort ?? "new") === value;
              return <Link key={value} href={link({ sort: value })} aria-current={active ? "true" : undefined} className={cn("rounded-md px-2.5 py-1 whitespace-nowrap transition-colors", active ? "bg-card font-semibold text-primary shadow-xs" : "text-muted-foreground hover:text-foreground")}>{label.replace("Price: ", "")}</Link>;
            })}
          </span>
        </span>
      </nav>
      {products.length ? <ProductGrid products={products} /> : (
        <Empty className="rounded-xl border bg-card">
          <EmptyHeader>
            <EmptyTitle>No fruits found</EmptyTitle>
            <EmptyDescription>Try another name, or ask for it in a custom order.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent><Link href="/custom-order" className={buttonVariants({ size: "lg" })}>Place a custom order</Link></EmptyContent>
        </Empty>
      )}
    </div>
  );
}
