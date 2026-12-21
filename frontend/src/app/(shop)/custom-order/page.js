import { CustomOrderForm } from "@/components/shop/custom-order-form";

export const metadata = { title: "Custom order", description: "পছন্দের ফল ও পরিমাণ লিখে পাঠান, আমরা দাম জানাব।" };

export default async function CustomOrder({ searchParams }) {
  const { fruit } = await searchParams;
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Custom order</h1>
        <p className="text-muted-foreground">অনুষ্ঠান, অফিস বা বাসার জন্য যেকোনো ফল যেকোনো পরিমাণে চাইতে পারেন। আমরা দাম জানাব, আপনি রাজি হলে তবেই অর্ডার।</p>
      </div>
      <CustomOrderForm fruit={typeof fruit === "string" ? fruit.slice(0, 100) : ""} />
    </div>
  );
}
