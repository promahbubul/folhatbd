import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/shop/logo";
import { taka, whatsappLink } from "@/lib/format";

function Column({ title, children }) {
  return (
    <div className="flex flex-col items-start gap-2 text-white/80">
      <h2 className="mb-1 font-semibold text-white">{title}</h2>
      {children}
    </div>
  );
}

export function Footer({ settings, categories, pages }) {
  const link = "hover:text-white hover:underline";
  return (
    <footer className="mt-16 bg-footer text-[0.95rem] text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 md:grid-cols-3 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1.2fr]">
        <div className="col-span-2 max-w-xs md:col-span-3 lg:col-span-1">
          <Logo name={settings.shopName} className="mb-3" />
          <p className="text-white/80">বাদামতলী আড়ত থেকে পাইকারি দরে কেনা ফল, কম দামে আপনার ঘরে।</p>
        </div>
        <Column title="Shop">
          <Link href="/products" className={link}>All fruits</Link>
          {categories.map((c) => <Link key={c.slug} href={`/products?category=${c.slug}`} className={link}>{c.name}</Link>)}
        </Column>
        <Column title="Information">
          {pages.map((p) => <Link key={p.slug} href={`/${p.slug}`} className={link}>{p.title}</Link>)}
          <Link href="/photo-credits" className={link}>Photo credits</Link>
        </Column>
        <Column title="Orders">
          <Link href="/offers" className={link}>Offers</Link>
          <Link href="/track" className={link}>Track order</Link>
          <Link href="/custom-order" className={link}>Custom order</Link>
          <Link href="/faq" className={link}>FAQ</Link>
          <Link href="/contact" className={link}>Contact us</Link>
        </Column>
        <Column title="Delivery and contact">
          <p>Inside Dhaka {taka(settings.deliveryInsideDhaka)}</p>
          <p>Outside Dhaka {taka(settings.deliveryOutsideDhaka)}</p>
          {settings.phone && <a href={`tel:${settings.phone}`} className={link}>{settings.phone}</a>}
          {settings.whatsapp && <a href={whatsappLink(settings.whatsapp)} className={link}>WhatsApp</a>}
          {settings.facebookUrl && <a href={settings.facebookUrl} className={link}>Facebook</a>}
          {settings.address && <p className="whitespace-pre-line">{settings.address}</p>}
        </Column>
      </div>
      <div className="border-t border-white/15">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-sm text-white/70">
          <p>© {new Date().getFullYear()} {settings.shopName}. Fresh fruit from Badamtoli, Dhaka.</p>
          <p className="flex gap-4">{pages.filter((p) => ["terms", "privacy"].includes(p.slug)).map((p) => <Link key={p.slug} href={`/${p.slug}`} className={link}>{p.title}</Link>)}</p>
        </div>
      </div>
    </footer>
  );
}

export function WhatsAppButton({ settings }) {
  if (!settings.whatsapp) return null;
  return (
    <a href={whatsappLink(settings.whatsapp, "ফল অর্ডার করতে চাই")} target="_blank" rel="noopener" aria-label="Message us on WhatsApp" className="fixed right-4 bottom-20 md:bottom-4 z-30 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
      <MessageCircle />
    </a>
  );
}
