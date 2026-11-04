
'use client';

import { useEffect, useRef, useState } from 'react';
import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import {
  Activity,
  BriefcaseBusiness,
  FileText,
  LayoutDashboard,
  LogOut,
  Mail,
  UserRound,
  X,
} from 'lucide-react';
import { AppDialog } from '@/components/common/AppDialog';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Logo } from '@/components/layout/Logo';
import { Navbar } from '@/components/layout/Navbar';
import { logout } from '@/lib/authApi';
import { clearToken } from '@/lib/auth';
import { getApiErrorMessage } from '@/lib/api';
import type { User } from '@/lib/types';

const navigationItems = [
  { title: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { title: 'My CVs', href: '/cvs', icon: FileText },
  { title: 'Job Applications', href: '/jobs', icon: BriefcaseBusiness },
  { title: 'Analyses', href: '/analyses', icon: Activity },
  { title: 'Cover Letters', href: '/cover-letters', icon: Mail },
  { title: 'Profile', href: '/settings/profile', icon: UserRound },
];

function NavigationItems({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation" className="space-y-1.5">
      {navigationItems.map((item) => {
        const Icon = item.icon;
        const isActive = item.href === '/dashboard'
          ? pathname === item.href
          : item.href === '/settings/profile'
            ? pathname.startsWith('/settings')
            : item.href === '/cvs'
              ? pathname.startsWith('/cvs')
              : item.href === '/cover-letters'
                ? pathname.startsWith('/cover-letters')
              : Boolean(item.href && pathname.startsWith(item.href));

        const className = `flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
          isActive
            ? 'bg-coral text-white shadow-sm'
            : item.href
              ? 'text-white/85 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
              : 'cursor-not-allowed text-white/55'
        }`;

        if (!item.href) {
          return (
            <div key={item.title} aria-disabled="true" title={`${item.title} workspace is not available yet`} className={className}>
              <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
              <span>{item.title}</span>
              <span className="ml-auto text-[10px] font-medium uppercase tracking-wide text-white/45">Soon</span>
            </div>
          );
        }

        return (
          <Link key={item.title} href={item.href} aria-current={isActive ? 'page' : undefined} onClick={onNavigate} className={className}>
            <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
            <span>{item.title}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function RouteAwareNavbar({
  user,
  menuOpen,
  menuButtonRef,
  onMenuClick,
}: {
  user: User | null;
  menuOpen: boolean;
  menuButtonRef: React.RefObject<HTMLButtonElement | null>;
  onMenuClick: () => void;
}) {
  const pathname = usePathname();
  const pageTitle = pathname.startsWith('/settings')
    ? 'Profile'
    : pathname.startsWith('/cvs/tailored/')
      ? 'Tailored CV details'
      : pathname.startsWith('/cvs/')
        ? 'CV details'
        : pathname.startsWith('/cvs')
          ? 'My CVs'
          : pathname.startsWith('/jobs/')
            ? 'Job details'
            : pathname.startsWith('/jobs')
              ? 'Job Applications'
              : pathname.startsWith('/analyses')
                ? 'ATS Analysis'
                : pathname.startsWith('/cover-letters')
                  ? 'Cover Letters'
                  : 'Dashboard';

  return (
    <Navbar
      title={pageTitle}
      user={user}
      menuOpen={menuOpen}
      menuButtonRef={menuButtonRef}
      onMenuClick={onMenuClick}
    />
  );
}

export function AppLayout({
  children,
  user,
}: {
  children: React.ReactNode;
  user: User | null;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoutConfirmationOpen, setLogoutConfirmationOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const mobileMenuWasOpen = useRef(false);

  useEffect(() => {
    if (mobileMenuOpen) {
      closeButtonRef.current?.focus();
    } else if (mobileMenuWasOpen.current) {
      menuButtonRef.current?.focus();
    }
    mobileMenuWasOpen.current = mobileMenuOpen;
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileMenuOpen]);

  function openLogoutConfirmation() {
    if (loggingOut) return;
    setLogoutError(null);
    setLogoutConfirmationOpen(true);
  }

  function closeLogoutConfirmation() {
    if (loggingOut) return;
    setLogoutConfirmationOpen(false);
    setLogoutError(null);
  }

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError(null);

    try {
      const response = await logout();

      if (!response.data.success) {
        throw new Error(response.data.error);
      }

      clearToken();
      queryClient.clear();
      setLogoutConfirmationOpen(false);
      router.replace('/');
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        clearToken();
        queryClient.clear();
        setLogoutConfirmationOpen(false);
        router.replace('/');
        return;
      }

      setLogoutError(
        getApiErrorMessage(
          error,
          'We could not sign you out. Your account is still open on this device. Please try again.',
        ),
      );

      setLoggingOut(false);
    }
  }

  function renderSidebar(mobile = false) {
    return (
      <aside id={mobile ? 'mobile-navigation' : undefined} className="flex h-full w-[264px] shrink-0 flex-col overflow-hidden bg-navy px-4 pb-4 pt-3 text-white">
        {/* Logo */}
        <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-white/15 px-1">
          <Link
            href="/"
            aria-label="CareerScan AI home"
            onClick={() => setMobileMenuOpen(false)}
            className="min-w-0"
          >
            <Logo isDark className={mobile ? 'h-20 w-44' : 'h-22 w-45'} />
          </Link>

          {mobile && (
            <button
              type="button"
              ref={closeButtonRef}
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="shrink-0 rounded-lg p-2 text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <div className="min-h-0 flex-1 overflow-y-auto py-5">
          <Suspense fallback={null}>
          <NavigationItems onNavigate={() => setMobileMenuOpen(false)} />
          </Suspense>
        </div>

        {/* User information and sign out */}
        <div className="shrink-0 border-t border-white/15 pt-4">
          {user && (
            <Link
              href="/settings/profile"
              onClick={() => setMobileMenuOpen(false)}
              className="mb-3 flex min-w-0 items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/10"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream text-sm font-semibold text-navy">
                {user.name.trim().slice(0, 1).toUpperCase()}
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-white">
                  {user.name}
                </span>
                <span className="block truncate text-xs text-white/70">
                  {user.email}
                </span>
              </span>
            </Link>
          )}

          <Button
            type="button"
            variant="ghost"
            onClick={openLogoutConfirmation}
            disabled={loggingOut}
            className="w-full justify-start px-3 text-white hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-5 w-5" />
            Sign out
          </Button>
        </div>
      </aside>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8fb] lg:flex">
      {/* Desktop sidebar */}
      <div className="hidden shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          {renderSidebar()}
        </div>
      </div>

      {/* Mobile sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 h-full w-full bg-slate-950/45"
          />

          <div className="absolute inset-y-0 left-0 h-full shadow-2xl">
            {renderSidebar(true)}
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Suspense fallback={<Navbar title="CareerScan AI" user={user} menuOpen={mobileMenuOpen} menuButtonRef={menuButtonRef} onMenuClick={() => setMobileMenuOpen(true)} />}>
          <RouteAwareNavbar
            user={user}
            menuOpen={mobileMenuOpen}
            menuButtonRef={menuButtonRef}
            onMenuClick={() => setMobileMenuOpen(true)}
          />
        </Suspense>

        <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
          {children}
        </main>
      </div>

      <AppDialog
        open={logoutConfirmationOpen}
        title="Sign out?"
        onClose={closeLogoutConfirmation}
        closeDisabled={loggingOut}
        className="max-w-md"
      >
        <div className="space-y-5">
          <p className="text-sm leading-6 text-slate-600">
            Are you sure you want to sign out of CareerScan AI?
          </p>
          {logoutError && <ErrorAlert message={logoutError} />}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={loggingOut} onClick={closeLogoutConfirmation}>
              Cancel
            </Button>
            <Button type="button" disabled={loggingOut} isLoading={loggingOut} loadingText="Signing out..." onClick={handleLogout}>
              Confirm sign out
            </Button>
          </div>
        </div>
      </AppDialog>
    </div>
  );
}
