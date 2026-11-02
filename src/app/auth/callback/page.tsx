import { Suspense } from 'react';
import { AuthLayout } from '@/components/layout/AuthLayout';
import OAuthCallback from './OAuthCallback';

export default function AuthCallbackPage({ searchParams }: PageProps<'/auth/callback'>) {
  return (
    <Suspense fallback={<AuthLayout><p role="status" className="py-16 text-center text-charcoal">Preparing Google sign-in...</p></AuthLayout>}>
      <AuthCallbackContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AuthCallbackContent({ searchParams }: { searchParams: PageProps<'/auth/callback'>['searchParams'] }) {
  const params = await searchParams;
  return (
    <OAuthCallback
      code={typeof params.code === 'string' ? params.code : undefined}
      errorCode={typeof params.error === 'string' ? params.error : undefined}
    />
  );
}
