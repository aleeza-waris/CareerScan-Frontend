import { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'ghost';
  isLoading?: boolean;
  loadingText?: string;
}

export function Button({ className, variant = 'primary', isLoading = false, loadingText = 'Loading...', disabled, children, ...props }: ButtonProps) {
  const baseStyles =
    'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50';

  const variants = {
    primary: 'bg-coral text-white hover:bg-coral-dark',
    outline: 'border border-coral text-coral hover:bg-coral-50',
    ghost: 'text-charcoal hover:bg-gray-100',
  };

  return (
    <button
      {...props}
      className={`${baseStyles} ${variants[variant]} ${className || ''}`}
      disabled={Boolean(disabled || isLoading)}
      aria-busy={isLoading || undefined}
    >
      {isLoading ? (
        <>
          <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            <span>{loadingText}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
