import { isApiRequest } from './api-security';

type Dependencies = {
  fetch: typeof fetch;
  getToken: () => string | null;
  refresh: () => Promise<boolean>;
  logout: () => void;
};

// No token or refresh behavior may be attached to storage URLs or other origins.
export function createAuthenticatedFetch(dependencies: Dependencies): typeof fetch {
  let refreshPromise: Promise<boolean> | null = null;
  return async (input, init) => {
    if (!isApiRequest(input)) return dependencies.fetch(input, init);
    const source = new Request(input instanceof Request ? input.clone() : new URL(String(input), window.location.href), init);
    const sessionEndpoint = /\/Auth\/(Login|Refresh|Logout)\/?$/i.test(new URL(source.url).pathname);
    const execute = () => {
      const request = source.clone();
      const headers = new Headers(request.headers);
      if (sessionEndpoint) headers.delete('Authorization');
      else {
        const token = dependencies.getToken();
        if (token) headers.set('Authorization', `Bearer ${token}`);
        else headers.delete('Authorization');
      }
      return dependencies.fetch(new Request(request, { headers, credentials: 'include', redirect: 'error' }));
    };
    const response = await execute();
    if (response.status !== 401 || sessionEndpoint || !dependencies.getToken()) return response;
    refreshPromise ??= dependencies.refresh().catch(() => false).finally(() => { refreshPromise = null; });
    if (await refreshPromise) return execute();
    dependencies.logout();
    return response;
  };
}
