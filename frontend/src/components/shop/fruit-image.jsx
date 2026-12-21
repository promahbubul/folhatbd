import { cn } from "@/lib/utils";

export function FruitImage({ src, alt, className, priority }) {
  return (
    <div className={cn("flex aspect-square items-center justify-center overflow-hidden rounded bg-muted text-center text-xs text-muted-foreground", className)}>
      {src ? (
        // backend আগেই ছবি ছোট করে webp বানায়, তাই next/image লাগে না
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} className="size-full object-cover" />
      ) : (
        "No photo"
      )}
    </div>
  );
}
