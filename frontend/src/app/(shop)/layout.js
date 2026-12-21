import { WhatsAppButton, Footer } from "@/components/shop/footer";
import { Header } from "@/components/shop/header";
import { MetaPixel } from "@/components/shop/meta-pixel";
import { get } from "@/lib/server-api";

export default async function ShopLayout({ children }) {
  const [settings, categories] = await Promise.all([get("/settings"), get("/categories")]);
  return (
    <>
      <Header settings={settings} categories={categories} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>
      <Footer settings={settings} categories={categories} />
      <WhatsAppButton settings={settings} />
      <MetaPixel />
    </>
  );
}
