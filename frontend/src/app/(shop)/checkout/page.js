import { CheckoutForm } from "@/components/shop/checkout-form";
import { get } from "@/lib/server-api";

export const metadata = { title: "Checkout" };

export default async function Checkout() {
  const [settings, areas, methods] = await Promise.all([get("/settings"), get("/areas"), get("/payment-methods")]);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Checkout</h1>
      <CheckoutForm settings={settings} areas={areas} methods={methods} />
    </div>
  );
}
