import { WhatsAppButton, Footer } from "@/components/shop/footer";
import { Header } from "@/components/shop/header";
import { MetaPixel } from "@/components/shop/meta-pixel";
import { get } from "@/lib/server-api";

export default async function ShopLayout({ children }) {
  const [settings, menu, pages, methods] = await Promise.all(["/settings", "/menu", "/pages", "/payment-methods"].map((path) => get(path)));
  return (
    <>
      <Header settings={settings} menu={menu} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:py-8">{children}</main>
      <Footer settings={settings} categories={menu} pages={pages} methods={methods ?? []} />
      <WhatsAppButton settings={settings} />
      <MetaPixel />
    </>
  );
}
