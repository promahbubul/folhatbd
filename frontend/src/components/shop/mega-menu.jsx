"use client";

import { NavigationMenu } from "@base-ui/react/navigation-menu";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { FruitImage } from "@/components/shop/fruit-image";
import { cn } from "@/lib/utils";

const PER_COLUMN = 7;
const top = "relative flex items-center gap-1 rounded-sm py-3 outline-none after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:scale-x-0 after:bg-primary after:transition-transform hover:text-primary hover:after:scale-x-100 focus-visible:ring-2 focus-visible:ring-ring data-popup-open:after:scale-x-100";

const MenuLink = ({ href, className, children }) => (
  <NavigationMenu.Link closeOnClick render={<Link href={href} />} className={cn("rounded-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring", className)}>{children}</NavigationMenu.Link>
);

function FruitColumn({ name, slug, fruits }) {
  const href = `/products?category=${slug}`;
  return (
    <div className="mb-7 break-inside-avoid">
      <MenuLink href={href} className="font-bold text-foreground">{name}</MenuLink>
      <ul className="mt-2 border-l pl-3">
        {fruits.slice(0, PER_COLUMN).map((f) => (
          <li key={f.slug}><MenuLink href={`/products/${f.slug}`} className="block py-1 text-[0.95rem] text-muted-foreground hover:text-primary">{f.name}</MenuLink></li>
        ))}
        {fruits.length > PER_COLUMN && <li><MenuLink href={href} className="block py-1 text-sm font-semibold text-primary hover:underline">See all {fruits.length} →</MenuLink></li>}
      </ul>
    </div>
  );
}

function Panel({ group }) {
  return (
    <div className="mx-auto flex max-w-7xl gap-10 px-4 py-7">
      <div className="min-w-0 flex-1">
        <MenuLink href={`/products?category=${group.slug}`} className="mb-6 inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 font-semibold text-primary hover:bg-primary hover:text-primary-foreground">Shop all {group.count} in {group.name} →</MenuLink>
        <div className="columns-3 gap-8 lg:columns-4">
          {group.children.map((c) => <FruitColumn key={c.slug} {...c} />)}
          {group.fruits.length > 0 && <FruitColumn name={group.name} slug={group.slug} fruits={group.fruits} />}
        </div>
      </div>
      {group.inSeason.length > 0 && (
        <div className="hidden w-64 shrink-0 self-start rounded-xl bg-muted p-5 lg:block">
          <p className="font-bold">In season now</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-4">
            {group.inSeason.map((f) => (
              <li key={f.slug}>
                <MenuLink href={`/products/${f.slug}`} className="block text-sm leading-snug font-medium hover:text-primary"><FruitImage src={f.image} alt="" className="mb-1.5 rounded-lg" />{f.name}</MenuLink>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function MegaMenu({ menu }) {
  const bar = useRef(null);
  return (
    <NavigationMenu.Root aria-label="Main menu" delay={80} closeDelay={150} ref={bar} className="hidden border-t md:block">
      <NavigationMenu.List className="mx-auto flex max-w-7xl gap-5 px-4 text-[0.95rem] font-medium whitespace-nowrap lg:gap-7">
        <NavigationMenu.Item><MenuLink href="/products" className={top}>All fruits</MenuLink></NavigationMenu.Item>
        {menu.map((g) => (
          <NavigationMenu.Item key={g.slug}>
            {g.children.length ? (
              <>
                <NavigationMenu.Trigger className={cn(top, "group cursor-pointer data-popup-open:text-primary")}>
                  {g.name}<ChevronDown className="size-4 transition-transform group-data-popup-open:rotate-180" />
                </NavigationMenu.Trigger>
                <NavigationMenu.Content><Panel group={g} /></NavigationMenu.Content>
              </>
            ) : (
              <MenuLink href={`/products?category=${g.slug}`} className={top}>{g.name}</MenuLink>
            )}
          </NavigationMenu.Item>
        ))}
        <NavigationMenu.Item className="ml-auto"><MenuLink href="/offers" className={cn(top, "font-semibold text-primary")}>Offers</MenuLink></NavigationMenu.Item>
        <NavigationMenu.Item><MenuLink href="/custom-order" className={top}>Custom order</MenuLink></NavigationMenu.Item>
      </NavigationMenu.List>
      <NavigationMenu.Portal>
        <NavigationMenu.Positioner anchor={bar} align="start" collisionPadding={0} className="z-50 w-(--anchor-width)">
          <NavigationMenu.Popup className="max-h-[calc(100dvh-10rem)] w-full overflow-y-auto border-y bg-card shadow-lift transition-opacity duration-150 outline-none data-ending-style:opacity-0 data-starting-style:opacity-0">
            <NavigationMenu.Viewport />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
  );
}
