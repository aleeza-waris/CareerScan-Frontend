'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { CircleAlert, ShieldCheck } from 'lucide-react';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { exchangeCode } from '@/lib/authApi';
import { getApiErrorMessage } from '@/lib/api';
import { setToken, setUser, takeReturnTo } from '@/lib/auth';
import type { AuthTokens } from '@/lib/types';

function isAuthTokens(value: unknown): value is AuthTokens {
  if (!value || typeof value !== 'object') return false;
  const result = value as Partial<AuthTokens>;
  return Boolean(
    typeof result.token === 'string' &&
    result.token.length > 0 &&
    result.user &&
    typeof result.user.id === 'string' &&
    typeof result.user.email === 'string' &&
    typeof result.user.name === 'string' &&
    typeof result.user.isVerified === 'boolean'
  );
}

function getOAuthErrorMessage(code: string): string {
  if (code === 'OAUTH_DENIED') return 'Google sign-in was cancelled. You can try again or sign in with your email.';
  if (code === 'ACCOUNT_EXISTS_WITH_PASSWORD') return 'An account already uses this email. Sign in with your password first, then connect Google from that account.';
  return 'Google sign-in could not be completed. Please try again.';
}

export default function OAuthCallback({ code, errorCode }: { code?: string; errorCode?: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(Boolean(code && !errorCode));
  const [error, setError] = useState<string | null>(() => {
    if (errorCode) return getOAuthErrorMessage(errorCode);
    return code ? null : 'Google did not return an authorization code. Please try signing in again.';
  });
  const exchangeStarted = useRef(false);

  useEffect(() => {
    if (!code || errorCode) return;
    if (exchangeStarted.current) return;
    exchangeStarted.current = true;
    const authorizationCode = code;

    async function redeemCode() {
      try {
        const response = await exchangeCode(authorizationCode);
        const result = response.data;
        if (!result.success || !isAuthTokens(result.data)) {
          throw new Error(result.success ? 'Google sign-in returned an incomplete session. Please try again.' : result.error);
        }
        queryClient.clear();
        setToken(result.data.token);
        setUser(result.data.user);
        router.replace(takeReturnTo());
      } catch (requestError: unknown) {
        setError(getApiErrorMessage(requestError, 'Google sign-in could not be completed. Please try again or sign in with your email and password.'));
        setLoading(false);
      }
    }

    void redeemCode();
  }, [code, errorCode, queryClient, router]);

  return (
    <AuthLayout>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl shadow-slate-900/[0.06] sm:p-8" aria-labelledby="oauth-heading">
        <span className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl ${loading ? 'bg-[#edf2f8] text-navy' : 'bg-rose-50 text-rose-700'}`}>
          {loading ? <ShieldCheck aria-hidden="true" className="h-7 w-7" /> : <CircleAlert aria-hidden="true" className="h-7 w-7" />}
        </span>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">Google sign-in</p>
        <h1 id="oauth-heading" className="mt-2 text-2xl font-bold tracking-tight text-charcoal">{loading ? 'Finishing sign-in' : 'Sign-in was not completed'}</h1>
        {loading ? (
          <>
            <p role="status" className="mt-3 text-sm leading-6 text-slate-600">Connecting your CareerScan AI account. This should only take a moment.</p>
            <div aria-hidden="true" className="mx-auto mt-6 h-7 w-7 animate-spin rounded-full border-[3px] border-[#f8c4b7] border-t-coral" />
          </>
        ) : (
          <>
            <div role="alert" className="mt-5 text-left"><ErrorAlert message={error || 'Google sign-in failed.'} /></div>
            <p className="mt-4 text-sm leading-6 text-slate-600">If you started from a protected page, your return destination is kept for the next sign-in attempt. You can retry Google sign-in or use your email and password.</p>
            <Button variant="primary" onClick={() => router.replace('/auth')} className="mt-6 min-h-11 px-5">Return to sign in</Button>
          </>
        )}
      </section>
    </AuthLayout>
  );
}
