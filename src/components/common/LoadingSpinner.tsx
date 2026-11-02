export function LoadingSpinner({ className, label = 'Loading...' }: { className?: string; label?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className || ''}`} role="status" aria-live="polite">
      <div aria-hidden="true" className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#f8c4b7] border-t-coral" />
      <p className="text-sm font-medium text-slate-600">{label}</p>
    </div>
  );
}
