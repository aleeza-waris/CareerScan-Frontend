import { Suspense } from 'react';
import AuthForm from './AuthForm';
import { getSafeReturnTo } from '@/lib/auth';

export default function AuthPage({ searchParams }: PageProps<'/auth'>) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-cream flex items-center justify-center text-charcoal" role="status">Loading sign in...</div>}>
      <AuthPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AuthPageContent({ searchParams }: { searchParams: PageProps<'/auth'>['searchParams'] }) {
  const params = await searchParams;
  const returnTo = typeof params.returnTo === 'string'
    ? getSafeReturnTo(params.returnTo)
    : undefined;

  return (
    <AuthForm
      initialMode={params.mode === 'register' ? 'register' : 'login'}
      initialReturnTo={returnTo}
      oauthError={typeof params.error === 'string' ? params.error : undefined}
    />
  );
}
