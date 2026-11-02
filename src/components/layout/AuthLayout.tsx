
import Link from 'next/link';
import { Logo } from '@/components/layout/Logo';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative isolate flex min-h-screen flex-col overflow-hidden bg-[#F5EBDD] px-4 py-4 sm:px-6 sm:py-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 -top-40 -z-10 h-96 w-96 rounded-full bg-[#eaf0f8] blur-3xl"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -right-36 -z-10 h-[30rem] w-[30rem] rounded-full bg-[#fff0e8] blur-3xl"
      />

      <Link
        href="/"
        aria-label="CareerScan AI home"
        className="mx-auto block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
      >
        <Logo className="h-20 w-48 sm:h-24 sm:w-56" />
      </Link>

      <div className="relative mx-auto flex w-full max-w-md flex-1 items-center justify-center py-5 sm:py-6">
        <div className="w-full">{children}</div>
      </div>

      <p className="relative mx-auto max-w-md pt-3 text-center text-xs text-slate-600">
        CareerScan AI · Your career workspace
      </p>
    </main>
  );
}
