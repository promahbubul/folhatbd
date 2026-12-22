import { PageTitle } from "@/components/shop/page-title";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { get } from "@/lib/server-api";

export const metadata = { title: "Checkout" };

export default async function Checkout() {
  const [settings, areas, methods] = await Promise.all([get("/settings"), get("/areas"), get("/payment-methods")]);
  return (
    <div className="space-y-6">
      <PageTitle title="Checkout" note="অ্যাকাউন্ট লাগবে না। অর্ডারের পর আমরা কল করে কনফার্ম করব।" />
      <CheckoutForm settings={settings} areas={areas} methods={methods} />
    </div>
  );
}
