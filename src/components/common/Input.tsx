import { InputHTMLAttributes, useId } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ className, label, error, id, ...props }: InputProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-charcoal mb-1">{label}</label>
      )}
      <input
        className={`min-h-11 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-charcoal outline-none transition-colors placeholder:text-slate-400 focus:border-coral focus:ring-2 focus:ring-coral/20 ${className || ''} ${
          error ? 'border-rose-500' : 'border-slate-300'
        }`}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        {...props}
      />
      {error && <p id={errorId} className="mt-1 text-xs text-coral">{error}</p>}
    </div>
  );
}
