import { Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { CartSheet } from "@/components/shop/cart-sheet";
import { Logo } from "@/components/shop/logo";
import { MegaMenu } from "@/components/shop/mega-menu";
import { MobileMenu } from "@/components/shop/mobile-menu";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { taka } from "@/lib/format";

export function Header({ settings, menu }) {
  return (
    <>
      <div className="bg-footer text-sm text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5">
          <p className="truncate">{settings.notice || `Delivery: Dhaka ${taka(settings.deliveryInsideDhaka)}, outside Dhaka ${taka(settings.deliveryOutsideDhaka)}${settings.freeInsideDhaka ? `. Free in Dhaka from ${taka(settings.freeInsideDhaka)}` : ""}`}</p>
          {settings.phone && <a href={`tel:${settings.phone}`} className="shrink-0 hover:underline">Call {settings.phone}</a>}
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="mx-auto flex max-w-7xl items-center gap-x-3 px-4 py-3 md:gap-x-10">
          <MobileMenu menu={menu} />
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
        <MegaMenu menu={menu} />
      </header>
    </>
  );
}
