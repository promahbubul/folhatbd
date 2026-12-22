import { cn } from "@/lib/utils";

// দোকানের সব ভেতরের পাতার একই শিরোনাম
export function PageTitle({ title, note, className, children }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <h1 className="text-3xl font-bold tracking-tight text-balance">{title}</h1>
      {note && <p className="text-lg text-muted-foreground">{note}</p>}
      {children}
    </div>
  );
}
