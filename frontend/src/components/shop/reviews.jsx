import { Star } from "lucide-react";
import { num, shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Stars({ value, className }) {
  return (
    <span role="img" aria-label={`${value} out of 5`} className={cn("inline-flex gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn("size-4", n <= Math.round(value) ? "fill-amber-500 text-amber-500" : "text-input")} />)}
    </span>
  );
}

export function RatingLine({ reviews, href }) {
  if (!reviews.count) return null;
  return (
    <a href={href} className="mt-1.5 inline-flex items-center gap-2 text-sm hover:underline">
      <Stars value={reviews.average} /> {reviews.average} ({num(reviews.count)} {reviews.count === 1 ? "review" : "reviews"})
    </a>
  );
}

export function ReviewList({ reviews }) {
  return (
    <section id="reviews" className="scroll-mt-40 space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <h2 className="text-2xl font-bold">Customer reviews</h2>
        {reviews.count > 0 && <p className="flex items-center gap-2"><Stars value={reviews.average} /> {reviews.average} out of 5</p>}
      </div>
      {reviews.count ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {reviews.items.map((r) => (
            <li key={r.id} className="space-y-1.5 rounded-xl border bg-card p-4 shadow-card">
              <p className="flex flex-wrap items-center gap-x-3"><span className="font-semibold">{r.name}</span> <Stars value={r.rating} /> <span className="text-sm text-muted-foreground">{shortDate(r.createdAt)}</span></p>
              {r.body && <p className="whitespace-pre-line">{r.body}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed bg-card p-6 text-center text-muted-foreground">No reviews yet. Customers can write one from Track order after delivery.</p>
      )}
    </section>
  );
}
