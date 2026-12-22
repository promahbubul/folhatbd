import Link from "next/link";
import { get } from "@/lib/server-api";
import { cn } from "@/lib/utils";

// তথ্যের পেজগুলোর একই কাঠামো: বাঁয়ে সূচি, ডানে লেখা
export async function InfoShell({ title, description, current, children }) {
  const pages = await get("/pages");
  const links = [...pages.map((p) => [`/${p.slug}`, p.title]), ["/faq", "FAQ"], ["/contact", "Contact us"]];
  return (
    <div className="grid gap-x-12 gap-y-8 pt-2 lg:grid-cols-[14rem_1fr]">
      <nav aria-label="Information" className="order-last border-t pt-6 lg:order-none lg:border-t-0 lg:pt-1">
        <ul className="grid gap-1 sm:grid-cols-2 lg:sticky lg:top-36 lg:grid-cols-1">
          {links.map(([href, label]) => (
            <li key={href}>
              <Link href={href} aria-current={href === current ? "page" : undefined} className={cn("block border-l-2 py-1.5 pl-3", href === current ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>{label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-balance">{title}</h1>
        {description && <p className="mt-2 text-lg text-muted-foreground">{description}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
