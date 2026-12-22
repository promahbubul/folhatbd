import { ListChecks, PhoneCall, Truck } from "lucide-react";
import { PageTitle } from "@/components/shop/page-title";
import { CustomOrderForm } from "@/components/shop/custom-order-form";

export const metadata = { title: "Custom order", description: "পছন্দের ফল ও পরিমাণ লিখে পাঠান, আমরা দাম জানাব।" };

const STEPS = [
  [ListChecks, "Send your list", "কোন ফল কতটুকু লাগবে লিখুন।"],
  [PhoneCall, "We call with the price", "আড়তের দর দেখে দাম জানাব।"],
  [Truck, "Delivered when you agree", "রাজি হলে তবেই অর্ডার, ফল হাতে পেয়ে টাকা।"],
];

export default async function CustomOrder({ searchParams }) {
  const { fruit } = await searchParams;
  return (
    <div className="space-y-6">
      <PageTitle title="Custom order" note="অনুষ্ঠান, অফিস বা বাসার জন্য যেকোনো ফল যেকোনো পরিমাণে চাইতে পারেন। আমরা দাম জানাব, আপনি রাজি হলে তবেই অর্ডার।" className="max-w-2xl" />
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem] lg:gap-12">
      <div className="rounded-xl border bg-card p-5 shadow-card sm:p-7"><CustomOrderForm fruit={typeof fruit === "string" ? fruit.slice(0, 100) : ""} /></div>
      <aside className="rounded-xl border border-primary/10 bg-secondary p-6">
        <h2 className="text-lg font-bold">How it works</h2>
        <ol className="mt-4 space-y-5">
          {STEPS.map(([Icon, title, text]) => (
            <li key={title} className="flex gap-3">
              <Icon className="mt-0.5 size-5 shrink-0 text-primary" />
              <span><span className="block font-semibold">{title}</span><span className="text-muted-foreground">{text}</span></span>
            </li>
          ))}
        </ol>
      </aside>
      </div>
    </div>
  );
}
