'use client';

import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ProfileForm } from '@/app/settings/profile/components/ProfileForm';
import { getCurrentUser } from '@/lib/authApi';
import { getApiErrorMessage } from '@/lib/api';

export default function ProfilePage() {
  const profileQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      const response = await getCurrentUser();
      if (!response.data.success || !response.data.data) {
        throw new Error(
          response.data.success
            ? 'The server returned an empty profile.'
            : response.data.error,
        );
      }
      return response.data.data;
    },
  });

  if (profileQuery.isLoading) {
    return <LoadingSpinner label="Loading your profile..." className="min-h-[55vh]" />;
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <section
        className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
        aria-labelledby="profile-error-title"
      >
        <h1 id="profile-error-title" className="text-xl font-semibold text-charcoal">
          Your profile could not load
        </h1>
        <div role="alert">
          <ErrorAlert
            message={getApiErrorMessage(
              profileQuery.error,
              'Check your connection and try again.',
            )}
          />
        </div>
        <Button variant="outline" onClick={() => void profileQuery.refetch()}>
          Try again
        </Button>
      </section>
    );
  }

  return <ProfileForm key={profileQuery.data.id} user={profileQuery.data} />;
}
