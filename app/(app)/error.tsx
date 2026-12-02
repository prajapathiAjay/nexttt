"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/**
 * Catches errors thrown while rendering any page in the signed-in app. The sidebar and
 * header (from the layout above) stay on screen; only the page area shows this.
 */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // In production this is where you'd report to Sentry or similar.
    console.error(error);
  }, [error]);

  // In production, Next.js replaces server error messages with a generic one (plus a
  // `digest` you can match in the server logs), so internal details never reach the browser.
  const digest = typeof error === "object" && error && "digest" in error ? String(error.digest) : null;

  return (
    <div role="alert" className="mx-auto max-w-md rounded-xl border border-rose-200 bg-white p-8 text-center">
      <h2 className="text-lg font-semibold text-zinc-900">Something went wrong</h2>
      <p className="mt-2 text-sm text-zinc-600">This part of the page couldn&apos;t load. Your data is safe.</p>
      {digest && <p className="mt-2 font-mono text-xs text-zinc-400">Error id: {digest}</p>}
      <Button className="mt-6" onClick={() => retry()}>
        Try again
      </Button>
    </div>
  );
}
