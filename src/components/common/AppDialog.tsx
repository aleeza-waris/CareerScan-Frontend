'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

type AppDialogProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  closeDisabled?: boolean;
};

/** Small native dialog for focused app flows without importing a UI library at route startup. */
export function AppDialog({ open, title, onClose, children, className = '', closeDisabled = false }: AppDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); if (!closeDisabled) onClose(); }}
      onClick={(event) => { if (event.target === dialogRef.current && !closeDisabled) onClose(); }}
      className={`m-auto max-h-[min(90vh,56rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-charcoal shadow-2xl backdrop:bg-slate-950/40 ${className}`}
    >
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
        <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
        <button type="button" disabled={closeDisabled} onClick={onClose} aria-label="Close dialog" className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100 disabled:opacity-50">×</button>
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </dialog>
  );
}
