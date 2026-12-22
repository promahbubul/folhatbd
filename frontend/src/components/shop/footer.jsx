import { Banknote, Clock, Mail, MapPin, MessageCircle, Phone, Truck } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/shop/logo";
import { PAYMENT, taka, whatsappLink } from "@/lib/format";

function Column({ title, children }) {
  return (
    <div className="flex flex-col items-start gap-2.5">
      <h2 className="mb-1 text-xs font-semibold tracking-wider text-footer-foreground uppercase">{title}</h2>
      {children}
    </div>
  );
}

const link = "text-footer-foreground/75 transition-colors hover:text-footer-foreground";

export function Footer({ settings, categories, pages, methods = [] }) {
  const pay = ["COD", ...new Set(methods.map((m) => m.type))];
  return (
    <footer className="mt-20 bg-footer text-[0.95rem] text-footer-foreground">
      <div className="mx-auto grid max-w-7xl gap-4 border-b border-white/10 px-4 py-6 sm:grid-cols-3">
        {[[Truck, "Delivery all over Bangladesh", `Dhaka ${taka(settings.deliveryInsideDhaka)} · Outside ${taka(settings.deliveryOutsideDhaka)}`],
          [Banknote, "Cash on delivery", "Check the fruit, then pay"],
          [Clock, "Straight from Badamtoli", "Bought at the wholesale market"]].map(([Icon, title, text]) => (
          <div key={title} className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10"><Icon className="size-5" /></span>
            <div><p className="font-semibold">{title}</p><p className="text-sm text-footer-foreground/65">{text}</p></div>
          </div>
        ))}
      </div>
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 md:grid-cols-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1.3fr]">
        <div className="col-span-2 max-w-xs md:col-span-3 lg:col-span-1">
          <Logo name={settings.shopName} className="mb-4 text-footer-foreground" />
          <p className="text-footer-foreground/75">বাদামতলী আড়ত থেকে পাইকারি দরে কেনা ফল, কম দামে আপনার ঘরে।</p>
          {(settings.whatsapp || settings.facebookUrl) && (
            <div className="mt-5 flex gap-2">
              {settings.facebookUrl && <a href={settings.facebookUrl} target="_blank" rel="noopener" className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">Facebook</a>}
              {settings.whatsapp && <a href={whatsappLink(settings.whatsapp)} target="_blank" rel="noopener" className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">WhatsApp</a>}
            </div>
          )}
        </div>
        <Column title="Shop">
          <Link href="/products" className={link}>All fruits</Link>
          {categories.slice(0, 7).map((c) => <Link key={c.slug} href={`/products?category=${c.slug}`} className={link}>{c.name}</Link>)}
        </Column>
        <Column title="Orders">
          <Link href="/offers" className={link}>Offers</Link>
          <Link href="/track" className={link}>Track order</Link>
          <Link href="/custom-order" className={link}>Custom order</Link>
          <Link href="/faq" className={link}>FAQ</Link>
          <Link href="/contact" className={link}>Contact us</Link>
        </Column>
        <Column title="Information">
          {pages.map((p) => <Link key={p.slug} href={`/${p.slug}`} className={link}>{p.title}</Link>)}
          <Link href="/photo-credits" className={link}>Photo credits</Link>
        </Column>
        <Column title="Get in touch">
          {settings.phone && <a href={`tel:${settings.phone}`} className={`${link} flex items-center gap-2`}><Phone className="size-4" /> {settings.phone}</a>}
          {settings.whatsapp && <a href={whatsappLink(settings.whatsapp)} className={`${link} flex items-center gap-2`}><MessageCircle className="size-4" /> WhatsApp</a>}
          {settings.address && <p className="flex gap-2 whitespace-pre-line text-footer-foreground/75"><MapPin className="mt-1 size-4 shrink-0" /> {settings.address}</p>}
          {!settings.phone && !settings.whatsapp && !settings.address && <Link href="/contact" className={link}>Contact page</Link>}
        </Column>
      </div>
      <div className="bg-black/20 pb-20 md:pb-0">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 text-sm text-footer-foreground/65 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {settings.shopName}. Fresh fruit from Badamtoli, Dhaka.</p>
          <div className="flex flex-wrap items-center gap-2">
            <span>We accept</span>
            {pay.map((t) => <span key={t} className="rounded-md bg-white/90 px-2 py-0.5 text-xs font-semibold text-footer">{t === "COD" ? "Cash" : PAYMENT[t]}</span>)}
          </div>
        </div>
      </div>
    </footer>
  );
}

export function WhatsAppButton({ settings }) {
  if (!settings.whatsapp) return null;
  return (
    <a href={whatsappLink(settings.whatsapp, "ফল অর্ডার করতে চাই")} target="_blank" rel="noopener" aria-label="Message us on WhatsApp" className="fixed right-4 bottom-20 z-30 flex size-13 items-center justify-center rounded-full bg-leaf text-white shadow-lift transition-transform hover:scale-105 md:bottom-5">
      <MessageCircle className="size-6" />
    </a>
  );
}
