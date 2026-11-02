import { Suspense } from 'react';
import { AuthLayout } from '@/components/layout/AuthLayout';
import VerificationResult from './VerificationResult';

export default function VerifyEmailPage({ searchParams }: PageProps<'/verify-email'>) {
  return (
    <Suspense fallback={<AuthLayout><p role="status" className="py-16 text-center text-charcoal">Checking verification link...</p></AuthLayout>}>
      <VerifyEmailContent searchParams={searchParams} />
    </Suspense>
  );
}

async function VerifyEmailContent({ searchParams }: { searchParams: PageProps<'/verify-email'>['searchParams'] }) {
  const params = await searchParams;
  return <VerificationResult token={typeof params.token === 'string' ? params.token : undefined} />;
}
