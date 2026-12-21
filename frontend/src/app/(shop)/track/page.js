import { TrackOrder } from "@/components/shop/track-order";

export const metadata = { title: "Track order" };

export default async function Track({ searchParams }) {
  const { code } = await searchParams;
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-2xl font-bold">Track order</h1>
      <TrackOrder code={typeof code === "string" ? code : ""} />
    </div>
  );
}
