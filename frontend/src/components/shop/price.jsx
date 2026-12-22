import { taka } from "@/lib/format";
import { cn } from "@/lib/utils";

// ০ মানে অ্যাডমিন এখনো দাম বসায়নি
export function Price({ variant, className, save }) {
  if (!variant.price) return <p className={cn(className, "text-base font-medium text-muted-foreground italic")}>Price on request</p>;
  return (
    <span className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className="font-bold">{taka(variant.price)}</span>
      {variant.comparePrice > variant.price && (
        <s className="text-[0.7em] text-muted-foreground"><span className="sr-only">Was </span>{taka(variant.comparePrice)}</s>
      )}
      {save && variant.comparePrice > variant.price && <span className="self-center rounded-sm bg-brand px-2 py-0.5 text-sm font-semibold text-brand-foreground">Save {taka(variant.comparePrice - variant.price)}</span>}
    </span>
  );
}
