'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { Suspense } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getSafeReturnTo, getToken } from '@/lib/auth';
import api, { getApiErrorMessage } from '@/lib/api';
import type { ApiResponse, User } from '@/lib/types';

function subscribeToHydration() {
  return () => {};
}

function getClientSnapshot() {
  return true;
}

function getServerSnapshot() {
  return false;
}

export function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  // Keep browser-only session data out of server HTML until hydration finishes.
  const hydrated = useSyncExternalStore(subscribeToHydration, getClientSnapshot, getServerSnapshot);
  const hasToken = hydrated && Boolean(getToken());

  const profileQuery = useQuery({
    queryKey: ['auth', 'me'],
    enabled: hasToken,
    queryFn: async () => {
      const response = await api.get<ApiResponse<User>>('/api/auth/me');
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.success ? 'The server returned an empty user profile.' : response.data.error);
      }
      return response.data.data;
    },
  });

  const profileError = profileQuery.isError
    ? getApiErrorMessage(profileQuery.error, 'We could not load your account details. You can still use this page; retry to refresh your account information.')
    : null;

  return (
    <>
      <Suspense fallback={null}>
        <AuthRouteGuard />
      </Suspense>
      {!hasToken || profileQuery.isPending ? (
        <LoadingSpinner label="Checking your session..." className="min-h-screen" />
      ) : profileError || !profileQuery.data ? (
        <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-6">
          <div role="alert">
            <ErrorAlert message={profileError || 'We could not verify your account. Please try again.'} />
          </div>
          <Button variant="outline" onClick={() => void profileQuery.refetch()} className="mt-4 self-start">Retry account details</Button>
        </main>
      ) : (
        <AppLayout user={profileQuery.data}>{children}</AppLayout>
      )}
    </>
  );
}

function AuthRouteGuard() {
  const router = useRouter();
  const pathname = usePathname() || '/dashboard';

  useEffect(() => {
    if (!getToken()) {
      const returnTo = getSafeReturnTo(pathname);
      router.replace(`/auth?returnTo=${encodeURIComponent(returnTo)}`);
    }
  }, [pathname, router]);

  return null;
}
