import Link from 'next/link';
import { Sparkles } from 'lucide-react';

export function EmptyState({
  title,
  description,
  action,
  actionLabel,
}: {
  title: string;
  description: string;
  action?: string;
  actionLabel?: string;
}) {
  return (
    <div className="py-10 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf2f8] text-navy">
        <Sparkles aria-hidden="true" className="h-5 w-5" />
      </div>
      <h3 className="font-semibold text-charcoal">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-6 text-slate-500">{description}</p>
      {action && actionLabel && (
        <Link href={action} className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl bg-coral px-4 text-sm font-semibold text-white transition hover:bg-coral-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
