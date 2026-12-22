import { MapPin, MessageCircle, Phone, ThumbsUp } from "lucide-react";
import { ContactForm } from "@/components/shop/contact-form";
import { InfoShell } from "@/components/shop/page-shell";
import { whatsappLink } from "@/lib/format";
import { get } from "@/lib/server-api";

export const metadata = { title: "Contact us", description: "প্রশ্ন, অভিযোগ বা বড় অর্ডারের জন্য আমাদের লিখুন।", alternates: { canonical: "/contact" } };

export default async function Contact() {
  const s = await get("/settings");
  const items = [
    s.phone && [Phone, "Phone", s.phone, `tel:${s.phone}`],
    s.whatsapp && [MessageCircle, "WhatsApp", s.whatsapp, whatsappLink(s.whatsapp)],
    s.facebookUrl && [ThumbsUp, "Facebook", "Visit our page", s.facebookUrl],
    s.address && [MapPin, "Address", s.address],
  ].filter(Boolean);
  return (
    <InfoShell title="Contact us" description={metadata.description} current="/contact">
      {items.length > 0 && (
        <dl className="mb-10 grid gap-3 sm:grid-cols-2">
          {items.map(([Icon, label, value, href]) => (
            <div key={label} className="flex gap-3 rounded-xl border bg-muted/40 p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary"><Icon className="size-5" /></span>
              <div><dt className="text-sm text-muted-foreground">{label}</dt><dd className="font-medium whitespace-pre-line">{href ? <a href={href} className="hover:underline">{value}</a> : value}</dd></div>
            </div>
          ))}
        </dl>
      )}
      <h2 className="mb-4 text-lg font-bold">Send a message</h2>
      <ContactForm />
    </InfoShell>
  );
}
