'use client';

import Link from 'next/link';
import { Menu } from 'lucide-react';
import type { RefObject } from 'react';
import type { User } from '@/lib/types';

export function Navbar({
  title,
  user,
  menuOpen,
  menuButtonRef,
  onMenuClick,
}: {
  title: string;
  user: User | null;
  menuOpen: boolean;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
  onMenuClick: () => void;
}) {
  const initials = user?.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'CS';

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          ref={menuButtonRef}
          onClick={onMenuClick}
          aria-label={menuOpen ? 'Navigation menu open' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls={menuOpen ? 'mobile-navigation' : undefined}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-charcoal transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral lg:hidden"
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
        </button>
        <h1 className="truncate text-lg font-semibold text-charcoal md:text-xl">{title}</h1>
      </div>

      <Link
        href="/settings/profile"
        className="ml-4 flex min-w-0 items-center gap-3 rounded-xl p-1.5 pr-2 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
        aria-label={user ? `View profile for ${user.name}` : 'View profile'}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e8eef7] text-sm font-semibold text-navy">
          {initials}
        </span>
        <span className="hidden min-w-0 text-left sm:block">
          <span className="block max-w-40 truncate text-sm font-semibold text-charcoal">{user?.name || 'Your account'}</span>
          <span className="block max-w-40 truncate text-xs text-slate-500">{user?.email || 'Profile settings'}</span>
        </span>
      </Link>
    </header>
  );
}
