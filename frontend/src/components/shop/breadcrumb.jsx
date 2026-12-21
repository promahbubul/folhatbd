import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";

// items: [[লেখা, লিংক]], শেষেরটা এই পেজ, তাই লিংক ছাড়া
export function Breadcrumb({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-1.5">
        {[["Home", "/"], ...items].map(([label, href], i) => (
          <Fragment key={label}>
            {i > 0 && <li aria-hidden><ChevronRight className="size-3.5" /></li>}
            <li>{href ? <Link href={href} className="hover:text-foreground hover:underline">{label}</Link> : <span aria-current="page" className="text-foreground">{label}</span>}</li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}

export const categoryTrail = ({ name, slug, parent }) =>
  [parent, { name, slug }].filter(Boolean).map((c) => [c.name, `/products?category=${c.slug}`]);
