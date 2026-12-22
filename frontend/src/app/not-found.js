import { Cherry } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 p-6 py-20 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-secondary text-primary"><Cherry className="size-8" strokeWidth={1.5} /></span>
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="text-lg text-muted-foreground">This fruit may no longer be on sale, or the link has changed.</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Link href="/products" className={buttonVariants({ size: "lg", className: "h-11 px-6" })}>See all fruits</Link>
        <Link href="/" className={buttonVariants({ size: "lg", variant: "outline", className: "h-11 px-6" })}>Go home</Link>
      </div>
    </main>
  );
}
