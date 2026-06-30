"use client";

import { Button } from "@/components/ui/button";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center gap-4 p-6 text-center">
      <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Something went wrong</h2>
      <p className="text-sm text-slate-600 dark:text-slate-300">{error.message}</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
