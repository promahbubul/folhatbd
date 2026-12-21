"use client";

import { Button } from "@/components/ui/button";

export default function Error() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">This page can&apos;t load right now</h1>
      <p className="text-muted-foreground">We can&apos;t reach the server. Please try again in a moment.</p>
      <Button size="lg" onClick={() => window.location.reload()}>Try again</Button>
    </main>
  );
}
