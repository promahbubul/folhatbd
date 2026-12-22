import { Phone } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { WhatsAppButton } from "@/components/shop/footer";
import { Logo } from "@/components/shop/logo";
import { MetaPixel } from "@/components/shop/meta-pixel";
import { get } from "@/lib/server-api";

// অ্যাডের পেজে দোকানের মেনু ও কার্ট নেই, যাতে ক্রেতা অন্য দিকে চলে না যান
export default async function LandingLayout({ children }) {
  const [settings, pages] = await Promise.all([get("/settings"), get("/pages")]);
  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-card/95 shadow-xs backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/"><Logo name={settings.shopName} /></Link>
          {settings.phone && <a href={`tel:${settings.phone}`} className={buttonVariants({ variant: "outline", className: "h-10" })}><Phone /> {settings.phone}</a>}
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:py-10">{children}</main>
      <footer className="mt-16 bg-footer pb-20 text-sm text-footer-foreground/75 md:pb-0">
        <div className="mx-auto flex max-w-5xl flex-wrap gap-x-6 gap-y-2 px-4 py-5">
          <p className="mr-auto font-medium text-footer-foreground">© {new Date().getFullYear()} {settings.shopName}</p>
          {pages.map((p) => <Link key={p.slug} href={`/${p.slug}`} className="hover:text-footer-foreground">{p.title}</Link>)}
        </div>
      </footer>
      <WhatsAppButton settings={settings} />
      <MetaPixel />
    </>
  );
}
