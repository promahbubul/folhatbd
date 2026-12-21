import { Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { CartSheet } from "@/components/shop/cart-sheet";
import { Logo } from "@/components/shop/logo";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { taka } from "@/lib/format";

export function Header({ settings, categories }) {
  return (
    <>
      <div className="bg-footer text-sm text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5">
          <p className="truncate">{settings.notice || `Delivery: Dhaka ${taka(settings.deliveryInsideDhaka)}, outside Dhaka ${taka(settings.deliveryOutsideDhaka)}${settings.freeInsideDhaka ? `. Free in Dhaka from ${taka(settings.freeInsideDhaka)}` : ""}`}</p>
          {settings.phone && <a href={`tel:${settings.phone}`} className="shrink-0 hover:underline">Call {settings.phone}</a>}
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="mx-auto flex max-w-7xl items-center gap-x-4 px-4 py-3 md:gap-x-10">
          <Link href="/" className="shrink-0 text-primary"><Logo name={settings.shopName} /></Link>
          <Form action="/products" className="min-w-0 flex-1 md:max-w-xl">
            <InputGroup className="h-10">
              <InputGroupInput name="q" type="search" placeholder="Search fruits" aria-label="Search fruits" />
              <InputGroupAddon><Search /></InputGroupAddon>
            </InputGroup>
          </Form>
          <Link href="/track" className="ml-auto hidden font-medium hover:text-primary md:block">Track order</Link>
          <CartSheet settings={settings} />
        </div>
        <nav aria-label="Main menu" className="border-t">
          <div className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-4 text-[0.95rem] font-medium whitespace-nowrap">
            <Link href="/products" className="py-2.5 hover:text-primary">All fruits</Link>
            {categories.map((c) => <Link key={c.id} href={`/products?category=${c.slug}`} className="py-2.5 hover:text-primary">{c.name}</Link>)}
            <Link href="/offers" className="py-2.5 text-brand hover:underline md:ml-auto">Offers</Link>
            <Link href="/custom-order" className="py-2.5 hover:text-primary">Custom order</Link>
            <Link href="/track" className="py-2.5 hover:text-primary md:hidden">Track order</Link>
          </div>
        </nav>
      </header>
    </>
  );
}
