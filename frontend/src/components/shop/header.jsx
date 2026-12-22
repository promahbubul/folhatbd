import { PackageSearch, Phone, Truck } from "lucide-react";
import Link from "next/link";
import { CartSheet } from "@/components/shop/cart-sheet";
import { Logo } from "@/components/shop/logo";
import { MegaMenu } from "@/components/shop/mega-menu";
import { MobileMenu } from "@/components/shop/mobile-menu";
import { SearchBox } from "@/components/shop/search-box";
import { taka } from "@/lib/format";

export function Header({ settings, menu }) {
  const delivery = `Dhaka ${taka(settings.deliveryInsideDhaka)}, outside Dhaka ${taka(settings.deliveryOutsideDhaka)}${settings.freeInsideDhaka ? `. Free in Dhaka from ${taka(settings.freeInsideDhaka)}` : ""}`;
  return (
    <>
      <div className="bg-footer text-sm text-footer-foreground/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2">
          <p className="flex min-w-0 items-center gap-2"><Truck className="size-4 shrink-0 opacity-80" /><span className="truncate">{settings.notice || `Delivery: ${delivery}`}</span></p>
          <div className="hidden shrink-0 items-center gap-5 sm:flex">
            {settings.phone && <a href={`tel:${settings.phone}`} className="flex items-center gap-1.5 hover:text-white"><Phone className="size-3.5" /> {settings.phone}</a>}
            <Link href="/track" className="hover:text-white">Track order</Link>
          </div>
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b bg-card/95 shadow-xs backdrop-blur supports-backdrop-filter:bg-card/85">
        <div className="mx-auto flex max-w-7xl items-center gap-x-3 px-4 py-3 md:gap-x-8">
          <MobileMenu menu={menu} settings={settings} />
          <Link href="/" className="shrink-0 text-primary"><Logo name={settings.shopName} /></Link>
          <SearchBox />
          <Link href="/track" className="ml-auto hidden items-center gap-2 rounded-lg px-3 py-2 font-medium hover:bg-muted hover:text-primary lg:flex"><PackageSearch className="size-5" /> Track order</Link>
          <CartSheet settings={settings} />
        </div>
        <MegaMenu menu={menu} />
      </header>
    </>
  );
}
