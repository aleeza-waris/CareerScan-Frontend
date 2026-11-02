
'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/common/Button';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Input } from '@/components/common/Input';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { googleAuthUrl, login, register } from '@/lib/authApi';
import { getApiErrorMessage } from '@/lib/api';
import {
  getPendingReturnTo,
  getSafeReturnTo,
  saveReturnTo,
  setToken,
  setUser,
} from '@/lib/auth';

export default function AuthForm({
  initialMode,
  initialReturnTo,
  oauthError,
}: {
  initialMode: 'login' | 'register';
  initialReturnTo?: string;
  oauthError?: string;
}) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    if (oauthError === 'OAUTH_DENIED') {
      return 'Google sign-in was cancelled. You can try again or sign in with your email.';
    }

    if (oauthError === 'ACCOUNT_EXISTS_WITH_PASSWORD') {
      return 'An account already uses this email. Sign in with your password first, then connect Google from that account.';
    }

    return oauthError
      ? 'Google sign-in could not be completed. Please try again.'
      : null;
  });
  const [message, setMessage] = useState<string | null>(null);

  const returnTo = getSafeReturnTo(
    initialReturnTo || getPendingReturnTo()
  );

  const router = useRouter();

  function changeMode(nextMode: 'login' | 'register') {
    setMode(nextMode);
    setError(null);
    setMessage(null);
  }

  const handleLogin = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const response = await login(email, password);
      const data = response.data;

      if (data.success && data.data) {
        setToken(data.data.token);
        setUser(data.data.user);
        router.replace(returnTo);
      } else {
        setError(
          'The server response did not include a valid sign-in session. Please try again.'
        );
      }
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'We could not sign you in. Check your email and password, then try again.'));
    } finally {
      setLoading(false);
    }
  }, [email, password, returnTo, router]);

  const handleRegister = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const response = await register(email, password, name);
      const data = response.data;

      if (data.success) {
        setMessage('If this email address is eligible, a verification email has been sent. Check your inbox and spam folder to continue.');
        setEmail('');
        setPassword('');
        setName('');
      } else {
        setError(getApiErrorMessage(new Error(data.error), 'We could not create your account. Check your details and try again.'));
      }
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'We could not create your account. Check your details and try again.'));
    } finally {
      setLoading(false);
    }
  }, [email, password, name]);

  const handleGoogleSignIn = () => {
    saveReturnTo(returnTo);
    window.location.href = googleAuthUrl;
  };

  return (
    <AuthLayout>
      <section
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/[0.06] sm:p-8"
        aria-labelledby="auth-title"
      >
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">
            CareerScan AI account
          </p>

          <h1
            id="auth-title"
            className="mt-2 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl"
          >
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            {mode === 'login'
              ? 'Sign in to continue to your career workspace.'
              : 'Get started with your CV and career progress in one place.'}
          </p>
        </div>

        <div
          className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
          role="tablist"
          aria-label="Account access"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => changeMode('login')}
            className={`min-h-10 rounded-lg text-sm font-semibold transition-colors ${
              mode === 'login'
                ? 'bg-white text-navy shadow-sm'
                : 'text-slate-600 hover:text-charcoal'
            }`}
          >
            Sign In
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => changeMode('register')}
            className={`min-h-10 rounded-lg text-sm font-semibold transition-colors ${
              mode === 'register'
                ? 'bg-white text-navy shadow-sm'
                : 'text-slate-600 hover:text-charcoal'
            }`}
          >
            Create Account
          </button>
        </div>

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <Input
              label="Email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label="Password"
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {error && (
              <div role="alert">
                <ErrorAlert message={error} />
              </div>
            )}

            {message && <SuccessAlert message={message} />}

            <Button
              type="submit"
              variant="primary"
              isLoading={loading}
              className="mt-2 w-full"
            >
              Sign In
            </Button>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => changeMode('register')}
                className="font-medium text-coral hover:underline"
              >
                Create account
              </button>
            </p>

            <GoogleSignInButton
              loading={loading}
              onClick={handleGoogleSignIn}
            />
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <Input
              label="Full Name"
              type="text"
              placeholder="Jane Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={120}
            />

            <Input
              label="Email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label="Password"
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />

            <p className="text-xs text-muted-foreground">
              Password must be at least 8 characters
            </p>

            {error && (
              <div role="alert">
                <ErrorAlert message={error} />
              </div>
            )}

            {message && (
              <div role="status">
                <SuccessAlert message={message} />
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              isLoading={loading}
              className="mt-2 w-full"
            >
              Create Account
            </Button>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => changeMode('login')}
                className="font-medium text-coral hover:underline"
              >
                Sign in
              </button>
            </p>

            <GoogleSignInButton
              loading={loading}
              onClick={handleGoogleSignIn}
            />
          </form>
        )}

        <p className="mt-6 text-center text-xs leading-5 text-slate-500">
          Use the email address associated with your CareerScan AI account.
        </p>
      </section>
    </AuthLayout>
  );
}

function GoogleSignInButton({
  loading,
  onClick,
}: {
  loading: boolean;
  onClick: () => void;
}) {
  return (
    <div className="mt-6">
      <hr className="mb-4 w-full border-gray-200" />

      <p className="mb-3 text-center text-sm text-muted-foreground">
        Or sign in with
      </p>

      <Button
        type="button"
        variant="outline"
        isLoading={loading}
        className="w-full"
        onClick={onClick}
      >
        <span className="flex items-center justify-center gap-2">
          <GoogleIcon />
          Sign in with Google
        </span>
      </Button>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      className="h-5 w-5"
    >
      <path
        fill="#4285F4"
        d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.9 6.1-15Z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"
      />
      <path
        fill="#FBBC05"
        d="M12.6 27.5a12 12 0 0 1 0-7v-5.3H5.8a20 20 0 0 0 0 17.6l6.8-5.3Z"
      />
      <path
        fill="#EA4335"
        d="M24 12.1c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6.1 29.5 4 24 4A20 20 0 0 0 5.8 15.2l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4Z"
      />
    </svg>
  );
}

function SuccessAlert({ message }: { message: string }) {
  return (
    <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">
      {message}
    </div>
  );
}
