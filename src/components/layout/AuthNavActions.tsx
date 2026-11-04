'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { isAuthenticated } from '@/lib/auth';

export function AuthNavActions() {
  const [isAuthed, setIsAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsAuthed(isAuthenticated());
  }, []);

  if (isAuthed === null) {
    return (
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <span className="h-9 w-24 shrink-0 rounded-lg bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (isAuthed) {
    return (
      <Link
        href="/dashboard"
        className="inline-flex min-h-10 items-center justify-center rounded-xl bg-coral px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-coral-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 sm:px-4"
      >
        Dashboard
      </Link>
    );
  }

  return (
    <div className="flex shrink-0 items-center gap-2 sm:gap-4">
      <Link
        href="/auth"
        className="rounded-lg px-2 py-2 text-sm font-semibold text-navy transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral sm:px-3"
      >
        Sign in
      </Link>
      <Link
        href="/auth?mode=register"
        className="inline-flex min-h-10 items-center justify-center rounded-xl bg-coral px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-coral-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 sm:px-4"
      >
        Get started
      </Link>
    </div>
  );
}
