import { taka } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Price({ variant, className }) {
  return (
    <span className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className="font-bold">{taka(variant.price)}</span>
      {variant.comparePrice > variant.price && (
        <s className="text-[0.7em] text-muted-foreground"><span className="sr-only">Was </span>{taka(variant.comparePrice)}</s>
      )}
    </span>
  );
}
