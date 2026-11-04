
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { API_HEADERS, API_URL } from './apiConfig';
import type { ApiResponse } from './types';
import { getSafeReturnTo } from './auth';

// Extend Axios request configuration with our custom interceptor option.
declare module 'axios' {
  interface AxiosRequestConfig {
    skipAuthInterceptors?: boolean;
  }
}

export const api = axios.create({
  baseURL: API_URL,
  headers: API_HEADERS,
});

// Attach the stored session token to protected API requests.
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (config.skipAuthInterceptors) return config;

  const token = typeof window !== 'undefined' ? sessionStorage.getItem('careerscan_token') : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Clear an invalid session and preserve the current page for login.
    if (error.response?.status === 401 && !error.config?.skipAuthInterceptors) {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('careerscan_token');
        sessionStorage.removeItem('careerscan_user');

        if (window.location.pathname !== '/auth') {
          const destination = getSafeReturnTo(`${window.location.pathname}${window.location.search}${window.location.hash}`);
          // This shared interceptor has no component router; reload into the public auth route after invalidation.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.href = `/auth?returnTo=${encodeURIComponent(destination)}`;
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
export { API_URL };

// Map known API failures to safe, useful copy. Unknown server text is never shown to users.
export function getApiErrorMessage(error: unknown, fallback: string): string {
  let raw = '';
  let status: number | undefined;
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    const body = error.response?.data;
    status = error.response?.status;
    raw = body && !body.success ? body.error : '';
    if (!error.response) return 'We could not reach CareerScan AI. Check your internet connection and try again.';
  } else if (error instanceof Error) {
    raw = error.message;
  }

  const message = raw.toLowerCase();
  if (/invalid (email|password|credentials)|incorrect (email|password)|invalid credentials/.test(message)) return 'That email and password combination was not recognized. Check your details and try again.';
  if (/already (registered|exists)|email.*(taken|in use)/.test(message)) return 'An account with this email already exists. Sign in or use a different email address.';
  if (/verification.*(expired|invalid)|invalid.*verification/.test(message)) return 'This verification link is no longer valid. Request a new link and try again.';
  if (/file.*(type|format|extension)|unsupported.*file|only.*(pdf|docx)|invalid file/.test(message)) return 'Choose a PDF or DOCX file and try again.';
  if (/file.*(large|size)|too large|exceeds.*size/.test(message)) return 'This file is too large. Choose a smaller file and try again.';
  if (/not found|does not exist|no longer available/.test(message)) return 'This item is no longer available. Refresh the page and try again.';
  if (/being analyzed/.test(message)) return 'This job is being analyzed. Wait for it to finish, then try removing it again.';
  if (/job.*analysis history|analysis history.*job/.test(message)) return 'This job has a saved analysis and cannot be removed. Keep it to preserve your results.';
  if (/job.*cover letter|cover letter.*job/.test(message)) return 'This job has a saved cover letter and cannot be removed. Keep it to preserve your work.';
  if (/job.*tailored cv|tailored cv.*job/.test(message)) return 'This job has a tailored CV and cannot be removed. Keep it to preserve your work.';
  if (/permission|not authorized|forbidden|access denied/.test(message)) return 'You do not have access to this item. Check that you are signed in to the correct account.';
  if (/rate limit|too many requests/.test(message)) return 'You have tried this several times. Wait a moment, then try again.';
  if (/timeout|timed out|temporarily unavailable/.test(message)) return 'This is taking longer than expected. Please try again in a moment.';

  if (status === 400 || status === 422) return 'Some information needs attention. Review the fields and try again.';
  if (status === 401) return 'Your session has expired. Sign in again to continue.';
  if (status === 403) return 'You do not have permission to do that.';
  if (status === 404) return 'This item is no longer available. Refresh the page and try again.';
  if (status === 409) return 'This action conflicts with a recent change. Refresh the page and try again.';
  if (status === 413) return 'This file is too large. Choose a smaller file and try again.';
  if (status === 415) return 'This file type is not supported. Choose a supported file and try again.';
  if (status === 429) return 'You have tried this several times. Wait a moment, then try again.';
  if (status !== undefined && status >= 500) return 'CareerScan AI could not complete that request. Please try again shortly.';
  return fallback;
}
