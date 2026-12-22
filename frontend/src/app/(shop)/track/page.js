import { PageTitle } from "@/components/shop/page-title";
import { TrackOrder } from "@/components/shop/track-order";

export const metadata = { title: "Track order" };

export default async function Track({ searchParams }) {
  const { code } = await searchParams;
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageTitle title="Track order" note="অর্ডার কোড আর অর্ডারের মোবাইল নম্বর দিয়ে খুঁজুন।" />
      <TrackOrder code={typeof code === "string" ? code : ""} />
    </div>
  );
}
