import type { User } from './types';

const TOKEN_KEY = 'careerscan_token';
const USER_KEY = 'careerscan_user';
const RETURN_TO_KEY = 'careerscan_return_to';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

export function getSafeReturnTo(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/dashboard';
  }

  try {
    const destination = new URL(value, 'https://careerscan.invalid');
    if (destination.origin !== 'https://careerscan.invalid') return '/dashboard';
    if (destination.pathname === '/auth' || destination.pathname.startsWith('/auth/')) {
      return '/dashboard';
    }
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return '/dashboard';
  }
}

export function saveReturnTo(value: string | null | undefined): void {
  if (typeof window === 'undefined') return;
  const safeDestination = getSafeReturnTo(value);
  sessionStorage.setItem(RETURN_TO_KEY, safeDestination);
}

export function getPendingReturnTo(): string {
  if (typeof window === 'undefined') return '/dashboard';
  return getSafeReturnTo(sessionStorage.getItem(RETURN_TO_KEY));
}

export function takeReturnTo(): string {
  if (typeof window === 'undefined') return '/dashboard';
  const destination = getPendingReturnTo();
  sessionStorage.removeItem(RETURN_TO_KEY);
  return destination;
}

export function getUser(): User | null {
  if (typeof window === 'undefined') return null;
  const raw = sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function setUser(user: User): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function isAuthenticated(): boolean {
  return !!getToken();
}
