"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main role="alert" className="mx-auto max-w-xl space-y-4 px-4 py-20">
      <h1>This page could not load</h1>
      <p className="text-muted">Your documents are safe. Try again, or come back in a few minutes.</p>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
