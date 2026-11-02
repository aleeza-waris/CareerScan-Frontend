'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Suspense } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { getSafeReturnTo, getToken, getUser } from '@/lib/auth';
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
  const [cachedUser] = useState<User | null>(() => getUser());
  // Keep browser-only session data out of server HTML until hydration finishes.
  const hydrated = useSyncExternalStore(subscribeToHydration, getClientSnapshot, getServerSnapshot);

  const profileQuery = useQuery({
    queryKey: ['auth', 'me'],
    enabled: hydrated && Boolean(getToken()),
    queryFn: async () => {
      const response = await api.get<ApiResponse<User>>('/api/auth/me');
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.success ? 'The server returned an empty user profile.' : response.data.error);
      }
      return response.data.data;
    },
  });

  const user = hydrated ? profileQuery.data || cachedUser : null;
  const profileError = profileQuery.isError
    ? getApiErrorMessage(profileQuery.error, 'We could not load your account details. You can still use this page; retry to refresh your account information.')
    : null;

  return (
    <>
      <Suspense fallback={null}>
        <AuthRouteGuard />
      </Suspense>
      <AppLayout user={user}>
      {profileError && (
        <div className="mb-5" role="alert">
          <ErrorAlert message={profileError} />
          <Button variant="outline" onClick={() => void profileQuery.refetch()} className="mt-3">Retry account details</Button>
        </div>
      )}
      {!hydrated && <LoadingSpinner className="min-h-72" />}
      <div className={hydrated ? 'block' : 'hidden'}>{children}</div>
      </AppLayout>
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
