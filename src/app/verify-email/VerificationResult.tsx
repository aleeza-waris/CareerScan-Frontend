'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CircleCheck, CircleX, MailCheck } from 'lucide-react';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { verifyEmail } from '@/lib/authApi';
import { getApiErrorMessage } from '@/lib/api';

type VerificationState = 'loading' | 'success' | 'error';

export default function VerificationResult({ token }: { token?: string }) {
  const [state, setState] = useState<VerificationState>(token ? 'loading' : 'error');
  const [message, setMessage] = useState(token
    ? 'Verifying your email address...'
    : 'This verification link is missing its token. Open the latest verification email and try again.');
  const requestStarted = useRef(false);

  useEffect(() => {
    if (requestStarted.current) return;
    requestStarted.current = true;
    if (!token) return;

    async function confirmEmail(verificationToken: string) {
      try {
        const response = await verifyEmail(verificationToken);
        const result = response.data;
        if (!result.success || !result.data?.isVerified) {
          throw new Error(result.success ? 'The server did not confirm email verification.' : result.error);
        }
        setState('success');
        setMessage('Your email address is verified. You can now sign in to your account.');
      } catch (error: unknown) {
        setState('error');
        setMessage(getApiErrorMessage(error, 'We could not verify this email. Open the latest verification link from your inbox and try again.'));
      }
    }

    void confirmEmail(token);
  }, [token]);

  return (
    <AuthLayout>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl shadow-slate-900/[0.06] sm:p-8" aria-labelledby="verification-heading">
        <span className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl ${state === 'success' ? 'bg-emerald-50 text-emerald-700' : state === 'error' ? 'bg-rose-50 text-rose-700' : 'bg-[#edf2f8] text-navy'}`}>
          {state === 'success' ? <CircleCheck aria-hidden="true" className="h-7 w-7" /> : state === 'error' ? <CircleX aria-hidden="true" className="h-7 w-7" /> : <MailCheck aria-hidden="true" className="h-7 w-7" />}
        </span>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">Account verification</p>
        <h1 id="verification-heading" className="mt-2 text-2xl font-bold tracking-tight text-charcoal">
          {state === 'success' ? 'Email verified' : state === 'error' ? 'We could not verify this link' : 'Verify your email'}
        </h1>

        {state === 'loading' ? (
          <p role="status" className="mt-3 text-sm leading-6 text-slate-600">{message}</p>
        ) : state === 'success' ? (
          <>
            <p role="status" className="mt-3 text-sm leading-6 text-slate-600">{message}</p>
            <Link href="/auth" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-coral px-5 text-sm font-semibold text-white transition hover:bg-coral-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2">Go to sign in</Link>
          </>
        ) : (
          <>
            <div role="alert" className="mt-5 text-left"><ErrorAlert message={message} /></div>
            <p className="mt-4 text-sm leading-6 text-slate-600">The link may have expired or already been used. Check your inbox for the latest verification email. A resend option is not available yet.</p>
            <Link href="/auth?mode=register" className="mt-5 inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 px-4 text-sm font-semibold text-navy transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">Return to registration</Link>
          </>
        )}
        {state === 'loading' && <div aria-hidden="true" className="mx-auto mt-6 h-7 w-7 animate-spin rounded-full border-[3px] border-[#f8c4b7] border-t-coral" />}
      </section>
    </AuthLayout>
  );
}
