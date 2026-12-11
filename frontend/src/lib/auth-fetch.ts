import { useCallback } from 'react';
import { createAuthenticatedFetch } from './auth-interceptor';

let currentToken: string | null = null;
let refreshCallback: (() => Promise<boolean>) | null = null;
let logoutCallback: (() => void) | null = null;
let installed = false;
export function setAuthToken(token: string | null) { currentToken = token; }
export function registerRefreshCallback(callback: () => Promise<boolean>) { refreshCallback = callback; }
export function registerLogoutCallback(callback: () => void) { logoutCallback = callback; }

export function installFetchInterceptor() {
  if (installed || typeof window === 'undefined') return;
  window.fetch = createAuthenticatedFetch({
    fetch: window.fetch.bind(window),
    getToken: () => currentToken,
    refresh: () => refreshCallback?.() ?? Promise.resolve(false),
    logout: () => logoutCallback?.()
  });
  installed = true;
}

export function useAuthFetch() {
  return useCallback((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init), []);
}
