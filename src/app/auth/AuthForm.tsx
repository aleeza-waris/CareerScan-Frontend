
'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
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
  isAuthenticated,
} from '@/lib/auth';
import { authFormSchema, type AuthFormInput, type AuthFormValues } from '@/lib/validations/auth.schema';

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
  const [loginPasswordVisible, setLoginPasswordVisible] = useState(false);
  const [registerPasswordVisible, setRegisterPasswordVisible] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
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
  const form = useForm<AuthFormInput, unknown, AuthFormValues>({
    resolver: zodResolver(authFormSchema),
    defaultValues: { mode: initialMode, email: '', password: '', name: '' },
    mode: 'onSubmit',
  });

  const returnTo = getSafeReturnTo(
    initialReturnTo || getPendingReturnTo()
  );

  const router = useRouter();
  const queryClient = useQueryClient();
  const loginTabRef = useRef<HTMLButtonElement>(null);
  const registerTabRef = useRef<HTMLButtonElement>(null);

  const [redirecting, setRedirecting] = useState<boolean | null>(null);

  useEffect(() => {
    if (isAuthenticated()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRedirecting(true);
      router.replace('/dashboard');
    } else {
      setRedirecting(false);
    }
  }, [router]);

  function changeMode(nextMode: 'login' | 'register') {
    setMode(nextMode);
    form.setValue('mode', nextMode);
    form.clearErrors();
    setLoginPasswordVisible(false);
    setRegisterPasswordVisible(false);
    setError(null);
    setMessage(null);
  }

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    let nextMode: 'login' | 'register' | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextMode = mode === 'login' ? 'register' : 'login';
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextMode = mode === 'login' ? 'register' : 'login';
    } else if (event.key === 'Home') {
      nextMode = 'login';
    } else if (event.key === 'End') {
      nextMode = 'register';
    }

    if (!nextMode) return;
    event.preventDefault();
    changeMode(nextMode);
    if (nextMode === 'login') loginTabRef.current?.focus();
    else registerTabRef.current?.focus();
  }

  const handleLogin = useCallback(async (values: Extract<AuthFormValues, { mode: 'login' }>) => {
    setError(null);
    setMessage(null);
    setEmailLoading(true);

    try {
      const response = await login(values.email, values.password);
      const data = response.data;

      if (data.success && data.data) {
        queryClient.clear();
        setToken(data.data.token);
        setUser(data.data.user);
        router.replace(returnTo);
      } else {
        setError(
          'We could not start your sign-in session. Please try again.'
        );
      }
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'We could not sign you in. Check your email and password, then try again.'));
    } finally {
      setEmailLoading(false);
    }
  }, [queryClient, returnTo, router]);

  const handleRegister = useCallback(async (values: Extract<AuthFormValues, { mode: 'register' }>) => {
    setError(null);
    setMessage(null);
    setEmailLoading(true);

    try {
      const response = await register(values.email, values.password, values.name);
      const data = response.data;

      if (data.success) {
        setMessage('If this email address is eligible, a verification email has been sent. Check your inbox and spam folder to continue.');
        form.reset({ mode: 'register', email: '', password: '', name: '' });
      } else {
        setError(getApiErrorMessage(new Error(data.error), 'We could not create your account. Check your details and try again.'));
      }
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'We could not create your account. Check your details and try again.'));
    } finally {
      setEmailLoading(false);
    }
  }, [form]);

  const handleSubmit = form.handleSubmit((values) =>
    values.mode === 'login' ? handleLogin(values) : handleRegister(values)
  );

  const handleGoogleSignIn = () => {
    setGoogleLoading(true);
    saveReturnTo(returnTo);
    window.location.href = googleAuthUrl;
  };

  if (redirecting !== false) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-cream text-center px-6">
        <p className="text-sm font-medium text-charcoal">
          {redirecting ? 'Redirecting to your dashboard...' : 'Loading...'}
        </p>
      </main>
    );
  }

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
          aria-orientation="horizontal"
          aria-label="Account access"
        >
          <button
            ref={loginTabRef}
            type="button"
            role="tab"
            id="auth-login-tab"
            aria-controls="auth-login-panel"
            aria-selected={mode === 'login'}
            tabIndex={mode === 'login' ? 0 : -1}
            onClick={() => changeMode('login')}
            onKeyDown={handleTabKeyDown}
            className={`min-h-10 rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 ${
              mode === 'login'
                ? 'bg-white text-navy shadow-sm'
                : 'text-slate-600 hover:text-charcoal'
            }`}
          >
            Sign In
          </button>

          <button
            ref={registerTabRef}
            type="button"
            role="tab"
            id="auth-register-tab"
            aria-controls="auth-register-panel"
            aria-selected={mode === 'register'}
            tabIndex={mode === 'register' ? 0 : -1}
            onClick={() => changeMode('register')}
            onKeyDown={handleTabKeyDown}
            className={`min-h-10 rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 ${
              mode === 'register'
                ? 'bg-white text-navy shadow-sm'
                : 'text-slate-600 hover:text-charcoal'
            }`}
          >
            Create Account
          </button>
        </div>

        <div
          id="auth-login-panel"
          role="tabpanel"
          aria-labelledby="auth-login-tab"
          tabIndex={mode === 'login' ? 0 : -1}
          hidden={mode !== 'login'}
        >
        {mode === 'login' && (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <input type="hidden" {...form.register('mode')} value={mode} />
            <Input
              {...form.register('email')}
              label="Email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              error={form.formState.errors.email?.message}
            />

            <div className="relative">
              <Input
                {...form.register('password')}
                label="Password"
                type={loginPasswordVisible ? 'text' : 'password'}
                placeholder="Password"
                autoComplete="current-password"
                error={form.formState.errors.password?.message}
                className="pr-12"
              />
              <button
                type="button"
                aria-label={loginPasswordVisible ? 'Hide password' : 'Show password'}
                aria-pressed={loginPasswordVisible}
                onClick={() => setLoginPasswordVisible((visible) => !visible)}
                className="absolute right-2 top-8 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
              >
                {loginPasswordVisible
                  ? <EyeOff aria-hidden="true" className="h-4 w-4" />
                  : <Eye aria-hidden="true" className="h-4 w-4" />}
              </button>
            </div>

            {error && (
              <div role="alert">
                <ErrorAlert message={error} />
              </div>
            )}

            {message && <SuccessAlert message={message} />}

            <Button
              type="submit"
              variant="primary"
              isLoading={emailLoading}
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
              loading={googleLoading}
              onClick={handleGoogleSignIn}
            />
          </form>
        )}
        </div>

        <div
          id="auth-register-panel"
          role="tabpanel"
          aria-labelledby="auth-register-tab"
          tabIndex={mode === 'register' ? 0 : -1}
          hidden={mode !== 'register'}
        >
        {mode === 'register' && (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <input type="hidden" {...form.register('mode')} value={mode} />
            <Input
              {...form.register('name')}
              label="Full Name (optional)"
              type="text"
              placeholder="Jane Doe"
              autoComplete="name"
              error={form.formState.errors.name?.message}
            />

            <Input
              {...form.register('email')}
              label="Email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              error={form.formState.errors.email?.message}
            />

            <div className="relative">
              <Input
                {...form.register('password')}
                label="Password"
                type={registerPasswordVisible ? 'text' : 'password'}
                placeholder="Password"
                autoComplete="new-password"
                error={form.formState.errors.password?.message}
                className="pr-12"
              />
              <button
                type="button"
                aria-label={registerPasswordVisible ? 'Hide password' : 'Show password'}
                aria-pressed={registerPasswordVisible}
                onClick={() => setRegisterPasswordVisible((visible) => !visible)}
                className="absolute right-2 top-8 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
              >
                {registerPasswordVisible
                  ? <EyeOff aria-hidden="true" className="h-4 w-4" />
                  : <Eye aria-hidden="true" className="h-4 w-4" />}
              </button>
            </div>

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
              isLoading={emailLoading}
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
              loading={googleLoading}
              onClick={handleGoogleSignIn}
            />
          </form>
        )}
        </div>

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
