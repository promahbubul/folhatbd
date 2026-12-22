import { cn } from "@/lib/utils";

// দোকানের সব ভেতরের পাতার একই শিরোনাম
export function PageTitle({ title, note, className, children }) {
  return (
    <div className={cn("relative space-y-1.5 overflow-hidden rounded-2xl border border-primary/10 bg-secondary/70 px-5 py-6 sm:px-8 sm:py-8", className)}>
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-primary" />
      <h1 className="text-3xl font-bold text-balance sm:text-4xl">{title}</h1>
      {note && <p className="text-lg text-muted-foreground">{note}</p>}
      {children}
    </div>
  );
}
