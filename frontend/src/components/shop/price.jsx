import { taka } from "@/lib/format";
import { cn } from "@/lib/utils";

// ০ মানে অ্যাডমিন এখনো দাম বসায়নি
export function Price({ variant, className }) {
  if (!variant.price) return <p className={cn(className, "text-base text-muted-foreground")}>Price on request</p>;
  return (
    <span className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className="font-bold">{taka(variant.price)}</span>
      {variant.comparePrice > variant.price && (
        <s className="text-[0.7em] text-muted-foreground"><span className="sr-only">Was </span>{taka(variant.comparePrice)}</s>
      )}
    </span>
  );
}
