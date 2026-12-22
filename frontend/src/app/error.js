"use client";

import { CloudOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-secondary text-primary"><CloudOff className="size-8" /></span>
      <h1 className="text-2xl font-bold">This page can&apos;t load right now</h1>
      <p className="text-muted-foreground">We can&apos;t reach the server. Please try again in a moment.</p>
      <Button size="lg" className="h-11 rounded-full px-6" onClick={() => window.location.reload()}>Try again</Button>
    </main>
  );
}
