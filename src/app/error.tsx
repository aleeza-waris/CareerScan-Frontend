'use client';

import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/common/Button';

export default function GlobalError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6">
      <main className="flex flex-col items-center justify-center gap-4 max-w-sm text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-coral-50">
          <AlertTriangle aria-hidden="true" className="h-8 w-8 text-coral" />
        </div>

        <h1
          id="global-error-heading"
          className="text-2xl font-bold tracking-tight text-charcoal"
        >
          Something went wrong
        </h1>
        <p
          id="global-error-description"
          className="mt-1 text-sm leading-6 text-slate-600"
        >
          We couldn&apos;t load this page. Please try again.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button onClick={() => reset()}>Try again</Button>
          <Link
            href="/dashboard"
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-charcoal transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
            aria-describedby="global-error-description"
          >
            Go to Dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}
