import Link from "next/link";
import { ProductGrid } from "@/components/shop/product-card";
import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { get } from "@/lib/server-api";

const SORTS = [["new", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"]];

const first = (v) => (Array.isArray(v) ? v[0] : v) || undefined;
const query = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
  return s ? `?${s}` : "";
};

async function load(searchParams) {
  const sp = await searchParams;
  const params = { category: first(sp.category), q: first(sp.q)?.slice(0, 100), sort: first(sp.sort) };
  const categories = await get("/categories");
  return { params, category: categories.find((c) => c.slug === params.category) };
}

export async function generateMetadata({ searchParams }) {
  const { category } = await load(searchParams);
  return { title: category?.name ?? "All fruits" };
}

export default async function Products({ searchParams }) {
  const { params, category } = await load(searchParams);
  const products = await get(`/products${query(params)}`);
  const link = (change) => `/products${query({ ...params, ...change })}`;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{params.q ? `Results for "${params.q}"` : (category?.name ?? "All fruits")}</h1>
      <nav aria-label="Sort" className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {SORTS.map(([value, label]) => {
          const active = (params.sort ?? "new") === value;
          return <Link key={value} href={link({ sort: value })} aria-current={active ? "true" : undefined} className={active ? "font-semibold text-primary underline underline-offset-4" : "text-muted-foreground hover:text-foreground"}>{label}</Link>;
        })}
      </nav>
      {products.length ? <ProductGrid products={products} /> : (
        <Empty className="border">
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
