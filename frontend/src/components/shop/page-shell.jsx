import Link from "next/link";
import { get } from "@/lib/server-api";
import { cn } from "@/lib/utils";

// তথ্যের পেজগুলোর একই কাঠামো: বাঁয়ে সূচি, ডানে লেখা
export async function InfoShell({ title, description, current, children }) {
  const pages = await get("/pages");
  const links = [...pages.map((p) => [`/${p.slug}`, p.title]), ["/faq", "FAQ"], ["/contact", "Contact us"]];
  return (
    <div className="grid gap-x-12 gap-y-8 pt-2 lg:grid-cols-[14rem_1fr]">
      <nav aria-label="Information" className="order-last lg:order-none">
        <p className="mb-2 px-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase lg:sticky lg:top-36">Help and information</p>
        <ul className="grid gap-0.5 rounded-xl border bg-card p-2 shadow-card sm:grid-cols-2 lg:sticky lg:top-44 lg:grid-cols-1">
          {links.map(([href, label]) => (
            <li key={href}>
              <Link href={href} aria-current={href === current ? "page" : undefined} className={cn("block rounded-lg px-3 py-2 transition-colors", href === current ? "bg-secondary font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>{label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="max-w-3xl rounded-2xl border bg-card p-6 shadow-card sm:p-10">
        <h1 className="text-3xl font-bold text-balance sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 text-lg text-muted-foreground">{description}</p>}
        <div className="mt-6 border-t pt-6">{children}</div>
      </div>
    </div>
  );
}
