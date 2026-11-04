import { Hexagon } from 'lucide-react';

export default function GlobalLoading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5EBDD] px-6 text-center">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-navy shadow-sm">
        <Hexagon aria-hidden="true" className="h-9 w-9" strokeWidth={2.2} />
      </span>
      <p className="text-sm font-bold tracking-wide text-navy">CareerScan AI</p>
      <h2 className="mt-2 text-xl font-semibold tracking-tight text-charcoal">Preparing your career workspace...</h2>
      <div
        className="mt-6 h-8 w-8 animate-spin rounded-full border-[3px] border-[#315B8C]/20 border-t-coral motion-reduce:animate-none"
        role="status"
        aria-label="Preparing your career workspace"
      />
    </div>
  );
}
