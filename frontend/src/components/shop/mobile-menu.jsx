"use client";

import { Apple, CircleHelp, Mail, Menu, MessageCircle, NotebookPen, PackageSearch, Phone, Sun, Tag } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LogoMark } from "@/components/shop/logo";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { whatsappLink } from "@/lib/format";

const TOP = [["/products", "All fruits", Apple], ["/products?inSeason=true", "In season now", Sun], ["/offers", "Offers", Tag]];
const MORE = [["/custom-order", "Custom order", NotebookPen], ["/track", "Track order", PackageSearch], ["/faq", "FAQ", CircleHelp], ["/contact", "Contact us", Mail]];

export function MobileMenu({ menu, settings }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const row = (href, label, Icon, className = "") => (
    <Link key={href} href={href} onClick={close} className={`flex min-h-12 items-center gap-3 rounded-lg px-2 text-base font-medium hover:bg-muted ${className}`}>
      {Icon && <Icon className="size-5 text-muted-foreground" />}{label}
    </Link>
  );
  const count = (n) => <span className="ml-auto text-sm font-normal text-muted-foreground">{n}</span>;
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button variant="ghost" size="icon-lg" aria-label="Open menu" className="-ml-2 md:hidden" />}><Menu className="size-6" /></SheetTrigger>
      <SheetContent side="left" className="w-[86%] gap-0 bg-card">
        <SheetHeader className="border-b"><SheetTitle className="flex items-center gap-2 text-lg font-bold"><LogoMark className="size-7" /> {settings.shopName}</SheetTitle></SheetHeader>
        <nav aria-label="Menu" className="flex-1 overflow-y-auto px-3 py-3">
          {TOP.map(([href, label, Icon]) => row(href, label, Icon, label === "Offers" ? "text-primary [&_svg]:text-primary" : ""))}
          <p className="mt-4 mb-1 px-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">Categories</p>
          <Accordion>
            {menu.filter((g) => g.children.length).map((g) => (
              <AccordionItem key={g.slug} value={g.slug} className="border-b-0">
                <AccordionTrigger className="min-h-12 items-center rounded-lg px-2 text-base hover:bg-muted hover:no-underline">{g.name}</AccordionTrigger>
                <AccordionContent className="ml-4 border-l pb-2 pl-2 [&_a]:no-underline">
                  {row(`/products?category=${g.slug}`, <>Shop all {count(g.count)}</>, null, "text-primary")}
                  {g.children.map((c) => row(`/products?category=${c.slug}`, <>{c.name} {count(c.fruits.length)}</>, null, "font-normal"))}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          {menu.filter((g) => !g.children.length).map((g) => row(`/products?category=${g.slug}`, g.name))}
          <div className="my-3 border-t" />
          {MORE.map(([href, label, Icon]) => row(href, label, Icon))}
        </nav>
        {(settings.phone || settings.whatsapp) && (
          <div className="grid grid-cols-2 gap-2 border-t p-4">
            {settings.phone && <a href={`tel:${settings.phone}`} className={buttonVariants({ variant: "outline", size: "lg" })}><Phone /> Call</a>}
            {settings.whatsapp && <a href={whatsappLink(settings.whatsapp, "ফল অর্ডার করতে চাই")} target="_blank" rel="noopener" className={buttonVariants({ size: "lg" })}><MessageCircle /> WhatsApp</a>}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
