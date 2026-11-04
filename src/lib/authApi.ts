
import api from './api';
import { API_URL } from './apiConfig';
import type { ApiResponse, AuthTokens, UpdateProfileData, User } from './types';

// Skip protected-session handling for public authentication requests.
const publicAuthConfig = { skipAuthInterceptors: true } as const;

// Authenticate using email and password.
export function login(email: string, password: string) {
  return api.post<ApiResponse<AuthTokens>>(
    '/api/auth/login',
    { email, password },
    publicAuthConfig
  );
}

// Register a new account.
export function register(email: string, password: string, name?: string) {
  return api.post<ApiResponse<never>>(
    '/api/auth/register',
    { email, password, ...(name === undefined ? {} : { name }) },
    publicAuthConfig
  );
}

// Exchange the temporary Google OAuth code for application session tokens.
export function exchangeCode(code: string) {
  return api.post<ApiResponse<AuthTokens>>(
    '/api/auth/exchange',
    { code },
    publicAuthConfig
  );
}

// Verify the user's email using the token received in the verification link.
export function verifyEmail(token: string) {
  return api.post<ApiResponse<{ id: string; email: string; isVerified: true }>>(
    '/api/auth/verify-email',
    { token },
    publicAuthConfig
  );
}

// Revoke the current authenticated session on the backend.
export function logout() {
  return api.post<ApiResponse<never>>('/api/auth/logout');
}

// Backend URL used to start the Google OAuth flow.
export const googleAuthUrl = `${API_URL}/api/auth/google`;


// Fetch the currently authenticated user's profile.
export function getCurrentUser() {
  return api.get<ApiResponse<User>>('/api/auth/me');
}

// Update the authenticated user's profile.
export function updateProfile(profileData: UpdateProfileData) {
  return api.put<ApiResponse<User>>('/api/auth/me', profileData);
}
