import Link from 'next/link';
import { FileText } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6">
      <main className="flex flex-col items-center justify-center gap-4 max-w-sm text-center">
        <div className="relative h-48 w-32">
          <span className="text-[8rem] font-bold tracking-tight text-navy">404</span>
          <div
            aria-hidden="true"
            className="absolute left-1/2 -translate-x-1/2 top-1/4 -translate-y-1/2 h-14 w-14 text-coral animate-float"
          >
            <FileText className="h-full w-full" />
          </div>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-charcoal">Oops! Page not found</h1>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          The page you&apos;re looking for doesn&apos;t exist or may have been moved.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/dashboard"
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-coral px-4 text-sm font-semibold text-white transition hover:bg-coral-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2"
          >
            Back to Dashboard
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-charcoal transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
          >
            Go to Home
          </Link>
        </div>
      </main>
    </div>
  );
}
