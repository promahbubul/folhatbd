"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/shop/logo";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const MORE = [["/custom-order", "Custom order"], ["/track", "Track order"], ["/faq", "FAQ"], ["/contact", "Contact us"]];

export function MobileMenu({ menu }) {
  const [open, setOpen] = useState(false);
  const row = (href, children, className = "") => (
    <Link key={href} href={href} onClick={() => setOpen(false)} className={`flex min-h-11 items-center justify-between gap-3 border-b text-base font-medium ${className}`}>{children}</Link>
  );
  const count = (n) => <span className="text-sm font-normal text-muted-foreground">{n}</span>;
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button variant="ghost" size="icon-lg" aria-label="Open menu" className="-ml-2 md:hidden" />}><Menu className="size-6" /></SheetTrigger>
      <SheetContent side="left" className="w-[85%] gap-0">
        <SheetHeader className="border-b"><SheetTitle className="flex items-center gap-2 text-lg font-bold"><LogoMark className="size-7" /> Menu</SheetTitle></SheetHeader>
        <nav aria-label="Menu" className="flex-1 overflow-y-auto px-4 pb-8">
          {row("/products", "All fruits")}
          {row("/products?inSeason=true", "In season now")}
          {row("/offers", "Offers", "font-semibold text-primary")}
          <Accordion>
            {menu.filter((g) => g.children.length).map((g) => (
              <AccordionItem key={g.slug} value={g.slug} className="border-b">
                <AccordionTrigger className="min-h-11 items-center text-base">{g.name}</AccordionTrigger>
                <AccordionContent className="pb-2 pl-3 [&_a]:no-underline">
                  {row(`/products?category=${g.slug}`, <>All {g.name} {count(g.count)}</>, "text-primary")}
                  {g.children.map((c) => row(`/products?category=${c.slug}`, <>{c.name} {count(c.fruits.length)}</>, "font-normal last:border-b-0"))}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          {menu.filter((g) => !g.children.length).map((g) => row(`/products?category=${g.slug}`, g.name))}
          {MORE.map(([href, label]) => row(href, label))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
