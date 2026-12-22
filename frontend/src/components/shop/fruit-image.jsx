import { Cherry } from "lucide-react";
import { cn } from "@/lib/utils";

export function FruitImage({ src, alt, className, priority }) {
  return (
    <div className={cn("@container flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground", className)}>
      {src ? (
        // backend আগেই ছবি ছোট করে webp বানায়, তাই next/image লাগে না
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} className="size-full object-cover" />
      ) : (
        // ছবি না থাকলে ভুল ছবির বদলে ফাঁকা ঘর
        <span role="img" aria-label={alt ? `${alt}: no photo yet` : "No photo yet"} className="flex flex-col items-center gap-1.5 opacity-60">
          <Cherry aria-hidden strokeWidth={1.25} className="size-10 sm:size-12" />
          <span className="hidden text-xs @[9rem]:block">Photo coming soon</span>
        </span>
      )}
    </div>
  );
}
