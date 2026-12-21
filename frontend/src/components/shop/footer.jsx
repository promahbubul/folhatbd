import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { taka, whatsappLink } from "@/lib/format";

function Column({ title, children }) {
  return (
    <div className="flex flex-col items-start gap-2 text-white/80">
      <h2 className="mb-1 font-semibold text-white">{title}</h2>
      {children}
    </div>
  );
}

export function Footer({ settings, categories }) {
  const link = "hover:text-white hover:underline";
  return (
    <footer className="mt-16 bg-footer text-[0.95rem] text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 md:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
        <div className="col-span-2 max-w-xs md:col-span-1">
          <p className="mb-2 text-xl font-bold">{settings.shopName}</p>
          <p className="text-white/80">বাদামতলী আড়ত থেকে পাইকারি দরে কেনা ফল, কম দামে আপনার ঘরে।</p>
        </div>
        <Column title="Shop">
          {categories.map((c) => <Link key={c.id} href={`/products?category=${c.slug}`} className={link}>{c.name}</Link>)}
        </Column>
        <Column title="Orders">
          <Link href="/track" className={link}>Track order</Link>
          <Link href="/custom-order" className={link}>Custom order</Link>
        </Column>
        <Column title="Delivery and contact">
          <p>Inside Dhaka {taka(settings.deliveryInsideDhaka)}</p>
          <p>Outside Dhaka {taka(settings.deliveryOutsideDhaka)}</p>
          {settings.phone && <a href={`tel:${settings.phone}`} className={link}>{settings.phone}</a>}
          {settings.whatsapp && <a href={whatsappLink(settings.whatsapp)} className={link}>WhatsApp</a>}
        </Column>
      </div>
      <p className="border-t border-white/15 px-4 py-4 text-center text-sm text-white/70">© {new Date().getFullYear()} {settings.shopName}</p>
    </footer>
  );
}

export function WhatsAppButton({ settings }) {
  if (!settings.whatsapp) return null;
  return (
    <a href={whatsappLink(settings.whatsapp, "ফল অর্ডার করতে চাই")} target="_blank" rel="noopener" aria-label="Message us on WhatsApp" className="fixed right-4 bottom-4 z-30 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
      <MessageCircle />
    </a>
  );
}
